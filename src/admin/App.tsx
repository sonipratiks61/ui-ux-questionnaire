
import React, { useEffect, useMemo, useState } from 'react';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import RefreshIcon from '@mui/icons-material/Refresh';
import SaveIcon from '@mui/icons-material/Save';
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  MenuItem,
  Paper,
  Select,
  Stack,
  Switch,
  Tab,
  Tabs,
  TextField,
  Typography
} from '@mui/material';
import { DragDropContext, Draggable, Droppable, type DropResult } from '@hello-pangea/dnd';
import type { Category, Component, Domain, Measure, Question } from '../types';

const UNCATEGORISED_ID = 'uncategorised';
const UNCATEGORISED_LABEL = 'Uncategorised';

type GroupedQuestion = {
  categoryId: string;
  categoryName: string;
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

type CategoryDialogState = {
  open: boolean;
  categoryIndex: number | null;
  data: Category;
  isNew: boolean;
};

type ComponentDialogState = {
  open: boolean;
  componentIndex: number | null;
  data: Component;
  isNew: boolean;
};

type MeasureDialogState = {
  open: boolean;
  measureIndex: number | null;
  data: Measure;
  isNew: boolean;
};

const createDefaultQuestion = (categoryId?: string | null): Question => ({
  id: `guideline-${Date.now()}`,
  prompt: '',
  componentId: null,
  measureId: null,
  inputType: 'radio',
  weight: 1,
  domainIds: [],
  categoryId: categoryId ?? null,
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

const defaultCategory: Category = {
  id: '',
  name: ''
};

const defaultComponent: Component = {
  id: '',
  name: ''
};

const defaultMeasure: Measure = {
  id: '',
  name: ''
};

const AdminApp = () => {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [domains, setDomains] = useState<Domain[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [components, setComponents] = useState<Component[]>([]);
  const [measures, setMeasures] = useState<Measure[]>([]);
  const [tab, setTab] = useState<'domains' | 'questions' | 'components' | 'measures' | 'categories'>('domains');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [dirtyQuestions, setDirtyQuestions] = useState(false);
  const [dirtyDomains, setDirtyDomains] = useState(false);
  const [dirtyCategories, setDirtyCategories] = useState(false);
  const [dirtyComponents, setDirtyComponents] = useState(false);
  const [dirtyMeasures, setDirtyMeasures] = useState(false);
  const [questionDialog, setQuestionDialog] = useState<QuestionDialogState | null>(null);
  const [domainDialog, setDomainDialog] = useState<DomainDialogState | null>(null);
  const [categoryDialog, setCategoryDialog] = useState<CategoryDialogState | null>(null);
  const [componentDialog, setComponentDialog] = useState<ComponentDialogState | null>(null);
  const [measureDialog, setMeasureDialog] = useState<MeasureDialogState | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [questionsRes, domainsRes, categoriesRes, componentsRes, measuresRes] = await Promise.all([
        fetch('/api/questions'),
        fetch('/api/domains'),
        fetch('/api/categories'),
        fetch('/api/components'),
        fetch('/api/measures')
      ]);

      if (!questionsRes.ok || !domainsRes.ok || !categoriesRes.ok || !componentsRes.ok || !measuresRes.ok) {
        throw new Error('Failed to load data');
      }

      const questionsData = (await questionsRes.json()) as Question[];
      const domainsData = (await domainsRes.json()) as Domain[];
      const categoriesData = (await categoriesRes.json()) as Category[];
      const componentsData = (await componentsRes.json()) as Component[];
      const measuresData = (await measuresRes.json()) as Measure[];

      setQuestions(questionsData);
      setDomains(domainsData);
      setCategories(categoriesData);
      setComponents(componentsData);
      setMeasures(measuresData);
      setDirtyQuestions(false);
      setDirtyDomains(false);
      setDirtyCategories(false);
      setDirtyComponents(false);
      setDirtyMeasures(false);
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
      if (dirtyCategories) {
        const res = await fetch('/api/categories', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(categories, null, 2)
        });
        if (!res.ok) throw new Error('Failed to save categories');
      }
      if (dirtyComponents) {
        const res = await fetch('/api/components', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(components, null, 2)
        });
        if (!res.ok) throw new Error('Failed to save components');
      }
      if (dirtyMeasures) {
        const res = await fetch('/api/measures', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(measures, null, 2)
        });
        if (!res.ok) throw new Error('Failed to save measures');
      }
      setDirtyQuestions(false);
      setDirtyDomains(false);
      setDirtyCategories(false);
      setDirtyComponents(false);
      setDirtyMeasures(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setSaving(false);
    }
  };

  const categoryMap = useMemo(() => {
    const map = new Map<string, Category>();
    categories.forEach((category) => map.set(category.id, category));
    return map;
  }, [categories]);

  const componentMap = useMemo(() => {
    const map = new Map<string, Component>();
    components.forEach((component) => map.set(component.id, component));
    return map;
  }, [components]);

  const measureMap = useMemo(() => {
    const map = new Map<string, Measure>();
    measures.forEach((measure) => map.set(measure.id, measure));
    return map;
  }, [measures]);

  const groupedQuestions: GroupedQuestion[] = useMemo(() => {
    const order: string[] = [];
    const map = new Map<string, GroupedQuestion>();

    questions.forEach((question, index) => {
      const categoryId = question.categoryId ?? null;
      const key = categoryId ?? UNCATEGORISED_ID;
      if (!map.has(key)) {
        const categoryName = categoryId
          ? categoryMap.get(categoryId)?.name ?? UNCATEGORISED_LABEL
          : UNCATEGORISED_LABEL;
        map.set(key, { categoryId: key, categoryName, items: [] });
        order.push(key);
      }
      map.get(key)!.items.push({ question, index });
    });

    return order.map((key) => map.get(key)!).filter(Boolean);
  }, [questions, categoryMap]);

  const handleQuestionDialogClose = () => setQuestionDialog(null);
  const handleDomainDialogClose = () => setDomainDialog(null);
  const handleCategoryDialogClose = () => setCategoryDialog(null);

  const handleComponentDialogClose = () => setComponentDialog(null);
  const handleMeasureDialogClose = () => setMeasureDialog(null);

  const openQuestionDialog = (questionIndex: number | null, categoryId?: string) => {
    if (questionIndex === null) {
      const defaultCategoryId = categoryId ?? categories[0]?.id ?? null;
      setQuestionDialog({
        open: true,
        questionIndex: null,
        data: createDefaultQuestion(defaultCategoryId),
        isNew: true
      });
    } else {
      const question = JSON.parse(JSON.stringify(questions[questionIndex])) as Question;
      const normalizedQuestion = {
        ...question,
        enabled: question.enabled ?? false
      };
      setQuestionDialog({
        open: true,
        questionIndex,
        data: normalizedQuestion,
        isNew: false
      });
    }
  };

  const openDomainDialog = (domainIndex: number | null) => {
    if (domainIndex === null) {
      setDomainDialog({ open: true, domainIndex: null, data: { ...defaultDomain }, isNew: true });
    } else {
      const domain = domains[domainIndex];
      setDomainDialog({ open: true, domainIndex, data: { ...domain }, isNew: false });
    }
  };

  const openCategoryDialog = (categoryIndex: number | null) => {
    if (categoryIndex === null) {
      setCategoryDialog({ open: true, categoryIndex: null, data: { ...defaultCategory }, isNew: true });
    } else {
      const category = categories[categoryIndex];
      setCategoryDialog({ open: true, categoryIndex, data: { ...category }, isNew: false });
    }
  };

  const openComponentDialog = (componentIndex: number | null) => {
    if (componentIndex === null) {
      setComponentDialog({ open: true, componentIndex: null, data: { ...defaultComponent }, isNew: true });
    } else {
      const component = components[componentIndex];
      setComponentDialog({ open: true, componentIndex, data: { ...component }, isNew: false });
    }
  };

  const openMeasureDialog = (measureIndex: number | null) => {
    if (measureIndex === null) {
      setMeasureDialog({ open: true, measureIndex: null, data: { ...defaultMeasure }, isNew: true });
    } else {
      const measure = measures[measureIndex];
      setMeasureDialog({ open: true, measureIndex, data: { ...measure }, isNew: false });
    }
  };

  const saveQuestionDialog = () => {
    if (!questionDialog) return;
    const { questionIndex, data, isNew } = questionDialog;

    const normalized: Question = {
      ...data,
      componentId: data.componentId ? data.componentId : null,
      measureId: data.measureId ? data.measureId : null,
      enabled: data.enabled ?? false
    };

    setQuestions((prev) => {
      if (isNew || questionIndex === null) {
        return [normalized, ...prev];
      }
      const next = [...prev];
      next[questionIndex] = normalized;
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

  const saveCategoryDialog = () => {
    if (!categoryDialog) return;
    const { categoryIndex, data, isNew } = categoryDialog;

    setCategories((prev) => {
      if (isNew || categoryIndex === null) {
        return [...prev, data];
      }
      const next = [...prev];
      next[categoryIndex] = data;
      return next;
    });
    setDirtyCategories(true);
    handleCategoryDialogClose();
  };

  const toggleQuestionEnabled = (questionIndex: number, enabled: boolean) => {
    setQuestions((prev) => {
      const next = [...prev];
      next[questionIndex] = { ...next[questionIndex], enabled };
      return next;
    });
    setDirtyQuestions(true);
  };

  const saveComponentDialog = () => {
    if (!componentDialog) return;
    const { componentIndex, data, isNew } = componentDialog;
    const previousId = !isNew && componentIndex !== null ? components[componentIndex]?.id : undefined;

    setComponents((prev) => {
      if (isNew || componentIndex === null) {
        return [...prev, data];
      }
      const next = [...prev];
      next[componentIndex] = data;
      return next;
    });

    if (previousId && previousId !== data.id) {
      let changed = false;
      setQuestions((prev) =>
        prev.map((question) => {
          if (question.componentId === previousId) {
            changed = true;
            return { ...question, componentId: data.id };
          }
          return question;
        })
      );
      if (changed) {
        setDirtyQuestions(true);
      }
    }

    setDirtyComponents(true);
    handleComponentDialogClose();
  };

  const saveMeasureDialog = () => {
    if (!measureDialog) return;
    const { measureIndex, data, isNew } = measureDialog;
    const previousId = !isNew && measureIndex !== null ? measures[measureIndex]?.id : undefined;

    setMeasures((prev) => {
      if (isNew || measureIndex === null) {
        return [...prev, data];
      }
      const next = [...prev];
      next[measureIndex] = data;
      return next;
    });

    if (previousId && previousId !== data.id) {
      let changed = false;
      setQuestions((prev) =>
        prev.map((question) => {
          if (question.measureId === previousId) {
            changed = true;
            return { ...question, measureId: data.id };
          }
          return question;
        })
      );
      if (changed) {
        setDirtyQuestions(true);
      }
    }

    setDirtyMeasures(true);
    handleMeasureDialogClose();
  };

  const handleQuestionDelete = (questionIndex: number) => {
    setQuestions((prev) => prev.filter((_, idx) => idx !== questionIndex));
    setDirtyQuestions(true);
  };

  const handleDomainDelete = (domainIndex: number) => {
    setDomains((prev) => prev.filter((_, idx) => idx !== domainIndex));
    setDirtyDomains(true);
  };

  const handleComponentDelete = (componentIndex: number) => {
    const componentId = components[componentIndex]?.id;
    setComponents((prev) => prev.filter((_, idx) => idx !== componentIndex));
    if (componentId) {
      let changed = false;
      setQuestions((prev) =>
        prev.map((question) => {
          if (question.componentId === componentId) {
            changed = true;
            return { ...question, componentId: null };
          }
          return question;
        })
      );
      if (changed) {
        setDirtyQuestions(true);
      }
    }
    setDirtyComponents(true);
  };

  const handleMeasureDelete = (measureIndex: number) => {
    const measureId = measures[measureIndex]?.id;
    setMeasures((prev) => prev.filter((_, idx) => idx !== measureIndex));
    if (measureId) {
      let changed = false;
      setQuestions((prev) =>
        prev.map((question) => {
          if (question.measureId === measureId) {
            changed = true;
            return { ...question, measureId: null };
          }
          return question;
        })
      );
      if (changed) {
        setDirtyQuestions(true);
      }
    }
    setDirtyMeasures(true);
  };

  const handleCategoryDelete = (categoryIndex: number) => {
    const categoryId = categories[categoryIndex]?.id;
    setCategories((prev) => prev.filter((_, idx) => idx !== categoryIndex));
    if (categoryId) {
      setQuestions((prev) =>
        prev.map((question) =>
          question.categoryId === categoryId ? { ...question, categoryId: null } : question
        )
      );
      setDirtyQuestions(true);
    }
    setDirtyCategories(true);
  };

  const handleComponentDialogDelete = () => {
    if (!componentDialog || componentDialog.componentIndex === null) return;
    handleComponentDelete(componentDialog.componentIndex);
    handleComponentDialogClose();
  };

  const handleMeasureDialogDelete = () => {
    if (!measureDialog || measureDialog.measureIndex === null) return;
    handleMeasureDelete(measureDialog.measureIndex);
    handleMeasureDialogClose();
  };

  const handleCategoryDialogDelete = () => {
    if (!categoryDialog || categoryDialog.categoryIndex === null) return;
    handleCategoryDelete(categoryDialog.categoryIndex);
    handleCategoryDialogClose();
  };

  const handleDragEnd = (result: DropResult) => {
    const { source, destination } = result;
    if (!destination) return;
    if (source.droppableId !== destination.droppableId) return;

    const droppableId = source.droppableId;
    const categoryId = droppableId === UNCATEGORISED_ID ? null : droppableId;

    const categoryIndexes = questions
      .map((question, index) => ({ question, index }))
      .filter(({ question }) => (question.categoryId ?? null) === categoryId)
      .map(({ index }) => index);

    if (categoryIndexes.length <= 1) return;

    const sourceIndex = source.index;
    const destinationIndex = destination.index;
    if (sourceIndex === destinationIndex) return;

    const ordered = categoryIndexes.map((idx) => questions[idx]);
    const [moved] = ordered.splice(sourceIndex, 1);
    ordered.splice(destinationIndex, 0, moved);

    setQuestions((prev) => {
      const next = [...prev];
      categoryIndexes.forEach((questionIndex, idx) => {
        next[questionIndex] = ordered[idx];
      });
      return next;
    });
    setDirtyQuestions(true);
  };

  const dirty = dirtyDomains || dirtyQuestions || dirtyCategories || dirtyComponents || dirtyMeasures;

  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!dirty) return;
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [dirty]);

  const handleTabChange = (
    _: React.SyntheticEvent,
    value: 'domains' | 'questions' | 'components' | 'measures' | 'categories'
  ) => {
    if (value !== tab && dirty) {
      const proceed = window.confirm('You have unsaved changes. Continue without saving?');
      if (!proceed) return;
    }
    setTab(value);
  };

  const categoryOptions = [{ id: '', name: UNCATEGORISED_LABEL }, ...categories];

  const questionDomainOptions = useMemo(() => {
    if (!questionDialog) {
      return domains;
    }

    const knownIds = new Set(domains.map((domain) => domain.id));
    const extras = questionDialog.data.domainIds
      .filter((domainId) => !knownIds.has(domainId))
      .map((domainId) => ({ id: domainId, name: domainId, description: '' }));

    return [...domains, ...extras];
  }, [domains, questionDialog?.data.domainIds]);

  const selectedDomainOptions = useMemo(() => {
    if (!questionDialog) {
      return [];
    }

    const optionMap = new Map(questionDomainOptions.map((domain) => [domain.id, domain]));

    return questionDialog.data.domainIds
      .map((domainId) => optionMap.get(domainId))
      .filter((domain): domain is Domain => Boolean(domain));
  }, [questionDialog?.data.domainIds, questionDomainOptions]);

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      <Stack spacing={3}>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1.5}
          alignItems={{ xs: 'flex-start', sm: 'center' }}
          justifyContent="space-between"
        >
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
          <Tab label={`Questions (${questions.length})`} value="questions" />
          <Tab label={`Domains (${domains.length})`} value="domains" />
          <Tab label={`Components (${components.length})`} value="components" />
          <Tab label={`Measures (${measures.length})`} value="measures" />
          <Tab label={`Categories (${categories.length})`} value="categories" />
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
                      <ListItem
                        key={`${domain.id}-${index}`}
                        disablePadding
                        secondaryAction={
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
                        }
                      >
                        <ListItemButton onClick={() => openDomainDialog(index)}>
                          <ListItemText
                            primary={domain.name || domain.id || `Domain ${index + 1}`}
                            secondary={domain.description}
                          />
                        </ListItemButton>
                      </ListItem>
                    ))}
                  </List>
                  {!domains.length && (
                    <Typography color="text.secondary">No domains yet. Add one to get started.</Typography>
                  )}
                </Stack>
              </Paper>
            )}

            {tab === 'components' && (
              <Paper variant="outlined" sx={{ p: 2 }}>
                <Stack spacing={2}>
                  <Button startIcon={<AddCircleOutlineIcon />} variant="outlined" onClick={() => openComponentDialog(null)}>
                    Add component
                  </Button>
                  <List>
                    {components.map((component, index) => (
                      <ListItem
                        key={`${component.id}-${index}`}
                        disablePadding
                        secondaryAction={
                          <IconButton
                            edge="end"
                            color="error"
                            onClick={(event) => {
                              event.stopPropagation();
                              handleComponentDelete(index);
                            }}
                            aria-label="Delete component"
                          >
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        }
                      >
                        <ListItemButton onClick={() => openComponentDialog(index)}>
                          <ListItemText
                            primary={component.name || component.id || `Component ${index + 1}`}
                            secondary={component.id}
                          />
                        </ListItemButton>
                      </ListItem>
                    ))}
                  </List>
                  {!components.length && (
                    <Typography color="text.secondary">No components yet. Add one to get started.</Typography>
                  )}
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
                        <Paper key={group.categoryId} variant="outlined" sx={{ p: 2 }}>
                          <Stack spacing={1.5}>
                            <Stack direction="row" alignItems="center" spacing={1}>
                              <Typography variant="h6" fontWeight={600}>
                                {group.categoryName}
                              </Typography>
                              <Chip label={`${group.items.length} questions`} size="small" />
                              <Button
                                size="small"
                                startIcon={<AddCircleOutlineIcon />}
                                onClick={() =>
                                  openQuestionDialog(
                                    null,
                                    group.categoryId === UNCATEGORISED_ID ? undefined : group.categoryId
                                  )
                                }
                              >
                                Add
                              </Button>
                            </Stack>

                            <Droppable droppableId={group.categoryId}>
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
                                              Weight {question.weight.toFixed(2)} | {question.inputType}
                                            </Typography>
                                            {(question.componentId || question.measureId) && (
                                              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={0.5}>
                                                {question.componentId && (
                                                  <Typography variant="caption" color="text.secondary">
                                                    Component: {componentMap.get(question.componentId ?? '')?.name ?? question.componentId}
                                                  </Typography>
                                                )}
                                                {question.measureId && (
                                                  <Typography variant="caption" color="text.secondary">
                                                    Measure: {measureMap.get(question.measureId ?? '')?.name ?? question.measureId}
                                                  </Typography>
                                                )}
                                              </Stack>
                                            )}
                                            {questions[index]?.enabled === false && (
                                              <Chip label="Disabled" color="warning" size="small" sx={{ mt: 0.5 }} />
                                            )}
                                          </Box>
                                          <FormControlLabel
                                            control={
                                              <Switch
                                                size="small"
                                                checked={questions[index]?.enabled === true}
                                                onChange={(event) => toggleQuestionEnabled(index, event.target.checked)}
                                                color="primary"
                                              />
                                            }
                                            label={questions[index]?.enabled === true ? 'Enabled' : 'Disabled'}
                                            sx={{ ml: 1.5 }}
                                          />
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

            {tab === 'measures' && (
              <Paper variant="outlined" sx={{ p: 2 }}>
                <Stack spacing={2}>
                  <Button startIcon={<AddCircleOutlineIcon />} variant="outlined" onClick={() => openMeasureDialog(null)}>
                    Add measure
                  </Button>
                  <List>
                    {measures.map((measure, index) => (
                      <ListItem
                        key={`${measure.id}-${index}`}
                        disablePadding
                        secondaryAction={
                          <IconButton
                            edge="end"
                            color="error"
                            onClick={(event) => {
                              event.stopPropagation();
                              handleMeasureDelete(index);
                            }}
                            aria-label="Delete measure"
                          >
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        }
                      >
                        <ListItemButton onClick={() => openMeasureDialog(index)}>
                          <ListItemText
                            primary={measure.name || measure.id || `Measure ${index + 1}`}
                            secondary={measure.id}
                          />
                        </ListItemButton>
                      </ListItem>
                    ))}
                  </List>
                  {!measures.length && (
                    <Typography color="text.secondary">No measures yet. Add one to get started.</Typography>
                  )}
                </Stack>
              </Paper>
            )}

            {tab === 'categories' && (
              <Paper variant="outlined" sx={{ p: 2 }}>
                <Stack spacing={2}>
                  <Button startIcon={<AddCircleOutlineIcon />} variant="outlined" onClick={() => openCategoryDialog(null)}>
                    Add category
                  </Button>
                  <List>
                    {categories.map((category, index) => (
                      <ListItem
                        key={`${category.id}-${index}`}
                        disablePadding
                        secondaryAction={
                          <IconButton
                            edge="end"
                            color="error"
                            onClick={(event) => {
                              event.stopPropagation();
                              handleCategoryDelete(index);
                            }}
                            aria-label="Delete category"
                          >
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        }
                      >
                        <ListItemButton onClick={() => openCategoryDialog(index)}>
                          <ListItemText
                            primary={category.name || category.id || `Category ${index + 1}`}
                            secondary={category.id}
                          />
                        </ListItemButton>
                      </ListItem>
                    ))}
                  </List>
                  {!categories.length && (
                    <Typography color="text.secondary">No categories yet. Add one to get started.</Typography>
                  )}
                </Stack>
              </Paper>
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
                      ? { ...prev, data: { ...prev.data, id: event.target.value } }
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
                      ? { ...prev, data: { ...prev.data, prompt: event.target.value } }
                      : prev
                  )
                }
              />
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
                <TextField
                  label="Component"
                  select
                  fullWidth
                  value={questionDialog.data.componentId ?? ''}
                  onChange={(event) =>
                    setQuestionDialog((prev) =>
                      prev
                        ? {
                            ...prev,
                            data: {
                              ...prev.data,
                              componentId: event.target.value === '' ? null : (event.target.value as string)
                            }
                          }
                        : prev
                    )
                  }
                >
                  <MenuItem value="">None</MenuItem>
                  {components.map((component) => (
                    <MenuItem key={component.id} value={component.id}>
                      {component.name}
                    </MenuItem>
                  ))}
                </TextField>
                <TextField
                  label="Measure"
                  select
                  fullWidth
                  value={questionDialog.data.measureId ?? ''}
                  onChange={(event) =>
                    setQuestionDialog((prev) =>
                      prev
                        ? {
                            ...prev,
                            data: {
                              ...prev.data,
                              measureId: event.target.value === '' ? null : (event.target.value as string)
                            }
                          }
                        : prev
                    )
                  }
                >
                  <MenuItem value="">None</MenuItem>
                  {measures.map((measure) => (
                    <MenuItem key={measure.id} value={measure.id}>
                      {measure.name}
                    </MenuItem>
                  ))}
                </TextField>
              </Stack>
              <FormControlLabel
                control={(
                  <Switch
                    checked={questionDialog.data.enabled !== false}
                    onChange={(event) =>
                      setQuestionDialog((prev) =>
                        prev
                          ? { ...prev, data: { ...prev.data, enabled: event.target.checked } }
                          : prev
                      )
                    }
                    color="primary"
                  />
                )}
                label={questionDialog.data.enabled !== false ? 'Question enabled' : 'Question disabled'}
              />

              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
                <Select
                  size="small"
                  sx={{ minWidth: 160 }}
                  value={questionDialog.data.inputType}
                  onChange={(event) =>
                    setQuestionDialog((prev) =>
                      prev
                        ? { ...prev, data: { ...prev.data, inputType: event.target.value as Question['inputType'] } }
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
                        ? { ...prev, data: { ...prev.data, weight: Number(event.target.value) } }
                        : prev
                    )
                  }
                />
                <Select
                  size="small"
                  value={questionDialog.data.categoryId ?? ''}
                  onChange={(event) =>
                    setQuestionDialog((prev) =>
                      prev
                        ? {
                            ...prev,
                            data: {
                              ...prev.data,
                              categoryId: event.target.value === '' ? null : (event.target.value as string)
                            }
                          }
                        : prev
                    )
                  }
                  fullWidth
                >
                  {categoryOptions.map((category) => (
                    <MenuItem key={category.id} value={category.id}>
                      {category.name}
                    </MenuItem>
                  ))}
                </Select>
              </Stack>
              <Autocomplete
                multiple
                options={questionDomainOptions}
                value={selectedDomainOptions}
                disableCloseOnSelect
                onChange={(_, newValue) =>
                  setQuestionDialog((prev) =>
                    prev
                      ? {
                          ...prev,
                          data: {
                            ...prev.data,
                            domainIds: newValue.map((domain) => domain.id)
                          }
                        }
                      : prev
                  )
                }
                getOptionLabel={(option) => option.name || option.id}
                isOptionEqualToValue={(option, value) => option.id === value.id}
                renderTags={(value, getTagProps) =>
                  value.map((option, index) => {
                    const chipProps = getTagProps({ index });
                    return (
                      <Chip
                        {...chipProps}
                        label={option.name || option.id}
                      />
                    );
                  })
                }
                renderInput={(params) => (
                  <TextField {...params} label="Domains" placeholder="Select domains" />
                )}
                sx={{ width: '100%' }}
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
                      ? { ...prev, data: { ...prev.data, id: event.target.value } }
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
                      ? { ...prev, data: { ...prev.data, name: event.target.value } }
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
                      ? { ...prev, data: { ...prev.data, description: event.target.value } }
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

      <Dialog open={!!componentDialog} onClose={handleComponentDialogClose} maxWidth="sm" fullWidth>
        <DialogTitle>{componentDialog?.isNew ? 'Add component' : 'Edit component'}</DialogTitle>
        <DialogContent>
          {componentDialog && (
            <Stack spacing={2} mt={1}>
              <TextField
                label="ID"
                value={componentDialog.data.id}
                onChange={(event) =>
                  setComponentDialog((prev) =>
                    prev
                      ? { ...prev, data: { ...prev.data, id: event.target.value } }
                      : prev
                  )
                }
              />
              <TextField
                label="Name"
                value={componentDialog.data.name}
                onChange={(event) =>
                  setComponentDialog((prev) =>
                    prev
                      ? { ...prev, data: { ...prev.data, name: event.target.value } }
                      : prev
                  )
                }
              />
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleComponentDialogClose}>Cancel</Button>
          {!componentDialog?.isNew && (
            <Button onClick={handleComponentDialogDelete} color="error">
              Delete
            </Button>
          )}
          <Button onClick={saveComponentDialog} variant="contained">
            Save
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={!!measureDialog} onClose={handleMeasureDialogClose} maxWidth="sm" fullWidth>
        <DialogTitle>{measureDialog?.isNew ? 'Add measure' : 'Edit measure'}</DialogTitle>
        <DialogContent>
          {measureDialog && (
            <Stack spacing={2} mt={1}>
              <TextField
                label="ID"
                value={measureDialog.data.id}
                onChange={(event) =>
                  setMeasureDialog((prev) =>
                    prev
                      ? { ...prev, data: { ...prev.data, id: event.target.value } }
                      : prev
                  )
                }
              />
              <TextField
                label="Name"
                value={measureDialog.data.name}
                onChange={(event) =>
                  setMeasureDialog((prev) =>
                    prev
                      ? { ...prev, data: { ...prev.data, name: event.target.value } }
                      : prev
                  )
                }
              />
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleMeasureDialogClose}>Cancel</Button>
          {!measureDialog?.isNew && (
            <Button onClick={handleMeasureDialogDelete} color="error">
              Delete
            </Button>
          )}
          <Button onClick={saveMeasureDialog} variant="contained">
            Save
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={!!categoryDialog} onClose={handleCategoryDialogClose} maxWidth="sm" fullWidth>
        <DialogTitle>{categoryDialog?.isNew ? 'Add category' : 'Edit category'}</DialogTitle>
        <DialogContent>
          {categoryDialog && (
            <Stack spacing={2} mt={1}>
              <TextField
                label="ID"
                value={categoryDialog.data.id}
                onChange={(event) =>
                  setCategoryDialog((prev) =>
                    prev
                      ? { ...prev, data: { ...prev.data, id: event.target.value } }
                      : prev
                  )
                }
              />
              <TextField
                label="Name"
                value={categoryDialog.data.name}
                onChange={(event) =>
                  setCategoryDialog((prev) =>
                    prev
                      ? { ...prev, data: { ...prev.data, name: event.target.value } }
                      : prev
                  )
                }
              />
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCategoryDialogClose}>Cancel</Button>
          {!categoryDialog?.isNew && (
            <Button onClick={handleCategoryDialogDelete} color="error">
              Delete
            </Button>
          )}
          <Button onClick={saveCategoryDialog} variant="contained">
            Save
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default AdminApp;


