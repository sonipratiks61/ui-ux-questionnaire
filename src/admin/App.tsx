import React, { useEffect, useMemo, useState } from 'react';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import RefreshIcon from '@mui/icons-material/Refresh';
import SaveIcon from '@mui/icons-material/Save';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  MenuItem,
  Paper,
  Select,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography
} from '@mui/material';
import { DragDropContext, Draggable, Droppable, type DropResult } from '@hello-pangea/dnd';
import type { Domain, Question } from '../types';

const UNCATEGORISED_LABEL = 'Uncategorised';

const defaultQuestion = (category: string): Question => ({
  id: `guideline-${Date.now()}`,
  prompt: '',
  inputType: 'radio',
  weight: 1,
  domainIds: [],
  category,
  options: [
    { value: 'implemented', label: 'Implemented', score: 1 },
    { value: 'partial', label: 'Partially implemented', score: 0.6 }
  ]
});

const defaultDomain: Domain = {
  id: '',
  name: '',
  description: ''
};

type GroupedQuestion = {
  category: string;
  items: Array<{ question: Question; index: number }>;
};

type QuestionDialogState = {
  open: boolean;
  questionIndex: number | null;
  data: Question;
  isNew: boolean;
};

type DomainDialogState = {
  open: boolean;
  domainIndex: number | null;
  data: Domain;
  isNew: boolean;
};

const AdminApp = () => {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [domains, setDomains] = useState<Domain[]>([]);
  const [tab, setTab] = useState<'domains' | 'questions'>('domains');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [dirtyQuestions, setDirtyQuestions] = useState(false);
  const [dirtyDomains, setDirtyDomains] = useState(false);
  const [questionDialog, setQuestionDialog] = useState<QuestionDialogState | null>(null);
  const [domainDialog, setDomainDialog] = useState<DomainDialogState | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [questionsRes, domainsRes] = await Promise.all([
        fetch('/api/questions'),
        fetch('/api/domains')
      ]);

      if (!questionsRes.ok || !domainsRes.ok) {
        throw new Error('Failed to load data');
      }

      const questionsData = (await questionsRes.json()) as Question[];
      const domainsData = (await domainsRes.json()) as Domain[];

      setQuestions(questionsData);
      setDomains(domainsData);
      setDirtyQuestions(false);
      setDirtyDomains(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const saveData = async () => {
    setSaving(true);
    setError('');
    try {
      if (dirtyQuestions) {
        const res = await fetch('/api/questions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(questions, null, 2)
        });
        if (!res.ok) throw new Error('Failed to save questions');
      }
      if (dirtyDomains) {
        const res = await fetch('/api/domains', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(domains, null, 2)
        });
        if (!res.ok) throw new Error('Failed to save domains');
      }
      setDirtyQuestions(false);
      setDirtyDomains(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setSaving(false);
    }
  };

  const groupedQuestions: GroupedQuestion[] = useMemo(() => {
    const order: string[] = [];
    const map = new Map<string, GroupedQuestion>();

    questions.forEach((question, index) => {
      const category = question.category?.trim() || UNCATEGORISED_LABEL;
      if (!map.has(category)) {
        map.set(category, { category, items: [] });
        order.push(category);
      }
      map.get(category)!.items.push({ question, index });
    });

    return order.map((category) => map.get(category)!).filter(Boolean);
  }, [questions]);

  const handleQuestionDialogClose = () => {
    setQuestionDialog(null);
  };

  const handleDomainDialogClose = () => {
    setDomainDialog(null);
  };

  const openQuestionDialog = (questionIndex: number | null, category?: string) => {
    if (questionIndex === null) {
      const defaultCategory = category ?? groupedQuestions[0]?.category ?? UNCATEGORISED_LABEL;
      setQuestionDialog({
        open: true,
        questionIndex: null,
        data: defaultQuestion(defaultCategory),
        isNew: true
      });
    } else {
      const question = questions[questionIndex];
      setQuestionDialog({
        open: true,
        questionIndex,
        data: JSON.parse(JSON.stringify(question)),
        isNew: false
      });
    }
  };

  const openDomainDialog = (domainIndex: number | null) => {
    if (domainIndex === null) {
      setDomainDialog({
        open: true,
        domainIndex: null,
        data: { ...defaultDomain },
        isNew: true
      });
    } else {
      const domain = domains[domainIndex];
      setDomainDialog({
        open: true,
        domainIndex,
        data: { ...domain },
        isNew: false
      });
    }
  };

  const saveQuestionDialog = () => {
    if (!questionDialog) return;
    const { questionIndex, data, isNew } = questionDialog;

    setQuestions((prev) => {
      if (isNew || questionIndex === null) {
        return [data, ...prev];
      }
      const next = [...prev];
      next[questionIndex] = data;
      return next;
    });
    setDirtyQuestions(true);
    handleQuestionDialogClose();
  };

  const saveDomainDialog = () => {
    if (!domainDialog) return;
    const { domainIndex, data, isNew } = domainDialog;

    setDomains((prev) => {
      if (isNew || domainIndex === null) {
        return [...prev, data];
      }
      const next = [...prev];
      next[domainIndex] = data;
      return next;
    });
    setDirtyDomains(true);
    handleDomainDialogClose();
  };

  const handleQuestionDelete = (questionIndex: number) => {
    setQuestions((prev) => prev.filter((_, idx) => idx !== questionIndex));
    setDirtyQuestions(true);
  };

  const handleDomainDelete = (domainIndex: number) => {
    setDomains((prev) => prev.filter((_, idx) => idx !== domainIndex));
    setDirtyDomains(true);
  };

  const handleDragEnd = (result: DropResult) => {
    const { source, destination } = result;
    if (!destination) return;
    if (source.droppableId !== destination.droppableId) return;

    const category = source.droppableId;
    const categoryIndexes = questions
      .map((question, index) => ({ question, index }))
      .filter(({ question }) => (question.category?.trim() || UNCATEGORISED_LABEL) === category)
      .map(({ index }) => index);

    if (categoryIndexes.length <= 1) return;

    const sourceIndex = source.index;
    const destinationIndex = destination.index;

    if (sourceIndex === destinationIndex) return;

    const reordered = [...categoryIndexes]
      .map((idx) => questions[idx]);

    const [moved] = reordered.splice(sourceIndex, 1);
    reordered.splice(destinationIndex, 0, moved);

    setQuestions((prev) => {
      const next = [...prev];
      categoryIndexes.forEach((questionPosition, idx) => {
        next[questionPosition] = reordered[idx];
      });
      return next;
    });
    setDirtyQuestions(true);
  };

  const dirty = dirtyDomains || dirtyQuestions;

  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!dirty) return;
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [dirty]);

  const handleTabChange = (_: React.SyntheticEvent, value: 'domains' | 'questions') => {
    if (value !== tab && dirty) {
      const proceed = window.confirm('You have unsaved changes. Continue without saving?');
      if (!proceed) {
        return;
      }
    }
    setTab(value);
  };

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      <Stack spacing={3}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ xs: 'flex-start', sm: 'center' }} justifyContent="space-between">
          <Typography variant="h4" fontWeight={700}>
            Questionnaire Admin
          </Typography>
          <Stack direction="row" spacing={1}>
            <Button variant="outlined" startIcon={<RefreshIcon />} onClick={loadData} disabled={loading || saving}>
              Reload
            </Button>
            <Button
              variant="contained"
              startIcon={saving ? <CircularProgress size={18} color="inherit" /> : <SaveIcon />}
              onClick={saveData}
              disabled={saving || loading || !dirty}
            >
              {saving ? 'Saving…' : 'Save changes'}
            </Button>
          </Stack>
        </Stack>

        <Tabs value={tab} onChange={handleTabChange}>
          <Tab label={`Domains (${domains.length})`} value="domains" />
          <Tab label={`Questions (${questions.length})`} value="questions" />
        </Tabs>

        {error && <Alert severity="error">{error}</Alert>}

        {loading ? (
          <Box display="flex" justifyContent="center" py={4}>
            <CircularProgress />
          </Box>
        ) : (
          <>
            {tab === 'domains' && (
              <Paper variant="outlined" sx={{ p: 2 }}>
                <Stack spacing={2}>
                  <Button startIcon={<AddCircleOutlineIcon />} variant="outlined" onClick={() => openDomainDialog(null)}>
                    Add domain
                  </Button>
                  <List>
                    {domains.map((domain, index) => (
                      <ListItem key={`${domain.id}-${index}`} disablePadding secondaryAction={
                        <IconButton
                          edge="end"
                          color="error"
                          onClick={(event) => {
                            event.stopPropagation();
                            handleDomainDelete(index);
                          }}
                          aria-label="Delete domain"
                        >
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      }>
                        <ListItemButton onClick={() => openDomainDialog(index)}>
                          <ListItemText
                            primary={domain.name || domain.id || `Domain ${index + 1}`}
                            secondary={domain.description}
                          />
                        </ListItemButton>
                      </ListItem>
                    ))}
                  </List>
                  {!domains.length && <Typography color="text.secondary">No domains yet. Add one to get started.</Typography>}
                </Stack>
              </Paper>
            )}

            {tab === 'questions' && (
              <Stack spacing={2}>
                <Button
                  startIcon={<AddCircleOutlineIcon />}
                  variant="outlined"
                  onClick={() => openQuestionDialog(null)}
                  sx={{ alignSelf: 'flex-start' }}
                >
                  Add question
                </Button>

                {!groupedQuestions.length ? (
                  <Alert severity="info">No questions available yet.</Alert>
                ) : (
                  <DragDropContext onDragEnd={handleDragEnd}>
                    <Stack spacing={2}>
                      {groupedQuestions.map((group) => (
                        <Paper key={group.category} variant="outlined" sx={{ p: 2 }}>
                          <Stack spacing={1.5}>
                            <Stack direction="row" alignItems="center" spacing={1}>
                              <Typography variant="h6" fontWeight={600}>
                                {group.category}
                              </Typography>
                              <Chip label={`${group.items.length} questions`} size="small" />
                              <Button size="small" startIcon={<AddCircleOutlineIcon />} onClick={() => openQuestionDialog(null, group.category)}>
                                Add
                              </Button>
                            </Stack>

                            <Droppable droppableId={group.category}>
                              {(provided) => (
                                <Stack ref={provided.innerRef} spacing={1} {...provided.droppableProps}>
                                  {group.items.map(({ question, index }, idx) => (
                                    <Draggable draggableId={question.id} index={idx} key={question.id}>
                                      {(dragProvided) => (
                                        <Paper
                                          ref={dragProvided.innerRef}
                                          {...dragProvided.draggableProps}
                                          sx={{ p: 1.5, display: 'flex', alignItems: 'center', gap: 1 }}
                                        >
                                          <Box {...dragProvided.dragHandleProps} sx={{ cursor: 'grab', px: 1 }}>
                                            <Typography variant="body2" color="text.secondary">
                                              ::
                                            </Typography>
                                          </Box>
                                          <Box sx={{ flexGrow: 1 }}>
                                            <Typography variant="subtitle2" fontWeight={600}>
                                              {question.prompt || question.id}
                                            </Typography>
                                            <Typography variant="caption" color="text.secondary">
                                              Weight {question.weight.toFixed(2)} · {question.inputType}
                                            </Typography>
                                          </Box>
                                          <IconButton size="small" onClick={() => openQuestionDialog(index)} aria-label="Edit question">
                                            <EditIcon fontSize="small" />
                                          </IconButton>
                                          <IconButton size="small" color="error" onClick={() => handleQuestionDelete(index)} aria-label="Delete question">
                                            <DeleteIcon fontSize="small" />
                                          </IconButton>
                                        </Paper>
                                      )}
                                    </Draggable>
                                  ))}
                                  {provided.placeholder}
                                </Stack>
                              )}
                            </Droppable>
                          </Stack>
                        </Paper>
                      ))}
                    </Stack>
                  </DragDropContext>
                )}
              </Stack>
            )}
          </>
        )}
      </Stack>

      <Dialog open={!!questionDialog} onClose={handleQuestionDialogClose} maxWidth="md" fullWidth>
        <DialogTitle>{questionDialog?.isNew ? 'Add question' : 'Edit question'}</DialogTitle>
        <DialogContent>
          {questionDialog && (
            <Stack spacing={2} mt={1}>
              <TextField
                label="ID"
                value={questionDialog.data.id}
                onChange={(event) =>
                  setQuestionDialog((prev) =>
                    prev
                      ? {
                          ...prev,
                          data: { ...prev.data, id: event.target.value }
                        }
                      : prev
                  )
                }
              />
              <TextField
                label="Prompt"
                multiline
                minRows={3}
                value={questionDialog.data.prompt}
                onChange={(event) =>
                  setQuestionDialog((prev) =>
                    prev
                      ? {
                          ...prev,
                          data: { ...prev.data, prompt: event.target.value }
                        }
                      : prev
                  )
                }
              />
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
                <Select
                  size="small"
                  sx={{ minWidth: 160 }}
                  value={questionDialog.data.inputType}
                  onChange={(event) =>
                    setQuestionDialog((prev) =>
                      prev
                        ? {
                            ...prev,
                            data: { ...prev.data, inputType: event.target.value as Question['inputType'] }
                          }
                        : prev
                    )
                  }
                >
                  <MenuItem value="radio">Radio</MenuItem>
                  <MenuItem value="dropdown">Dropdown</MenuItem>
                </Select>
                <TextField
                  label="Weight"
                  size="small"
                  type="number"
                  value={questionDialog.data.weight}
                  onChange={(event) =>
                    setQuestionDialog((prev) =>
                      prev
                        ? {
                            ...prev,
                            data: { ...prev.data, weight: Number(event.target.value) }
                          }
                        : prev
                    )
                  }
                />
                <TextField
                  label="Category"
                  size="small"
                  value={questionDialog.data.category ?? ''}
                  onChange={(event) =>
                    setQuestionDialog((prev) =>
                      prev
                        ? {
                            ...prev,
                            data: { ...prev.data, category: event.target.value }
                          }
                        : prev
                    )
                  }
                  fullWidth
                />
              </Stack>
              <TextField
                label="Domain IDs (comma separated; leave blank for all)"
                value={questionDialog.data.domainIds.join(', ')}
                onChange={(event) =>
                  setQuestionDialog((prev) =>
                    prev
                      ? {
                          ...prev,
                          data: {
                            ...prev.data,
                            domainIds: event.target.value
                              .split(',')
                              .map((id) => id.trim())
                              .filter(Boolean)
                          }
                        }
                      : prev
                    )
                }
              />
              <Stack spacing={1}>
                <Typography variant="subtitle2" fontWeight={600}>
                  Options
                </Typography>
                <Stack spacing={1}>
                  {questionDialog.data.options.map((option, optionIndex) => (
                    <Stack key={`${option.value}-${optionIndex}`} direction={{ xs: 'column', sm: 'row' }} spacing={1} alignItems="flex-start">
                      <TextField
                        label="Value"
                        size="small"
                        value={option.value}
                        onChange={(event) =>
                          setQuestionDialog((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  data: {
                                    ...prev.data,
                                    options: prev.data.options.map((opt, idx) =>
                                      idx === optionIndex ? { ...opt, value: event.target.value } : opt
                                    )
                                  }
                                }
                              : prev
                          )
                        }
                        sx={{ width: { xs: '100%', sm: 160 } }}
                      />
                      <TextField
                        label="Label"
                        size="small"
                        value={option.label}
                        onChange={(event) =>
                          setQuestionDialog((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  data: {
                                    ...prev.data,
                                    options: prev.data.options.map((opt, idx) =>
                                      idx === optionIndex ? { ...opt, label: event.target.value } : opt
                                    )
                                  }
                                }
                              : prev
                          )
                        }
                        fullWidth
                      />
                      <TextField
                        label="Score"
                        size="small"
                        type="number"
                        value={option.score}
                        onChange={(event) =>
                          setQuestionDialog((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  data: {
                                    ...prev.data,
                                    options: prev.data.options.map((opt, idx) =>
                                      idx === optionIndex ? { ...opt, score: Number(event.target.value) } : opt
                                    )
                                  }
                                }
                              : prev
                          )
                        }
                        sx={{ width: { xs: '100%', sm: 120 } }}
                      />
                      <IconButton
                        onClick={() =>
                          setQuestionDialog((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  data: {
                                    ...prev.data,
                                    options: prev.data.options.filter((_, idx) => idx !== optionIndex)
                                  }
                                }
                              : prev
                          )
                        }
                        size="small"
                        color="error"
                        aria-label="Remove option"
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Stack>
                  ))}
                  <Button
                    startIcon={<AddCircleOutlineIcon />}
                    size="small"
                    onClick={() =>
                      setQuestionDialog((prev) =>
                        prev
                          ? {
                              ...prev,
                              data: {
                                ...prev.data,
                                options: [...prev.data.options, { value: '', label: '', score: 0 }]
                              }
                            }
                          : prev
                      )
                    }
                  >
                    Add option
                  </Button>
                </Stack>
              </Stack>
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleQuestionDialogClose}>Cancel</Button>
          <Button onClick={saveQuestionDialog} variant="contained">
            Save
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={!!domainDialog} onClose={handleDomainDialogClose} maxWidth="sm" fullWidth>
        <DialogTitle>{domainDialog?.isNew ? 'Add domain' : 'Edit domain'}</DialogTitle>
        <DialogContent>
          {domainDialog && (
            <Stack spacing={2} mt={1}>
              <TextField
                label="ID"
                value={domainDialog.data.id}
                onChange={(event) =>
                  setDomainDialog((prev) =>
                    prev
                      ? {
                          ...prev,
                          data: { ...prev.data, id: event.target.value }
                        }
                      : prev
                  )
                }
              />
              <TextField
                label="Name"
                value={domainDialog.data.name}
                onChange={(event) =>
                  setDomainDialog((prev) =>
                    prev
                      ? {
                          ...prev,
                          data: { ...prev.data, name: event.target.value }
                        }
                      : prev
                  )
                }
              />
              <TextField
                label="Description"
                multiline
                minRows={3}
                value={domainDialog.data.description}
                onChange={(event) =>
                  setDomainDialog((prev) =>
                    prev
                      ? {
                          ...prev,
                          data: { ...prev.data, description: event.target.value }
                        }
                      : prev
                  )
                }
              />
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleDomainDialogClose}>Cancel</Button>
          {!domainDialog?.isNew && (
            <Button
              onClick={() => {
                if (domainDialog?.domainIndex !== null && domainDialog?.domainIndex !== undefined) {
                  handleDomainDelete(domainDialog.domainIndex);
                }
                handleDomainDialogClose();
              }}
              color="error"
            >
              Delete
            </Button>
          )}
          <Button onClick={saveDomainDialog} variant="contained">
            Save
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default AdminApp;
