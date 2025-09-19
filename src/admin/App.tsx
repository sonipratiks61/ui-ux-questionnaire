import { useEffect, useMemo, useState } from 'react';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import DeleteIcon from '@mui/icons-material/Delete';
import RefreshIcon from '@mui/icons-material/Refresh';
import SaveIcon from '@mui/icons-material/Save';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  IconButton,
  MenuItem,
  Paper,
  Select,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography
} from '@mui/material';
import type { Domain, Question } from '../types';

const defaultOption = () => ({ value: '', label: '', score: 0 });

const AdminApp = () => {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [domains, setDomains] = useState<Domain[]>([]);
  const [tab, setTab] = useState<'domains' | 'questions'>('domains');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [dirtyQuestions, setDirtyQuestions] = useState(false);
  const [dirtyDomains, setDirtyDomains] = useState(false);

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
      const questionsData: Question[] = await questionsRes.json();
      const domainsData: Domain[] = await domainsRes.json();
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
          body: JSON.stringify(questions)
        });
        if (!res.ok) throw new Error('Failed to save questions');
      }
      if (dirtyDomains) {
        const res = await fetch('/api/domains', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(domains)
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

  const handleDomainFieldChange = (index: number, key: keyof Domain, value: string) => {
    setDomains((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [key]: value };
      return next;
    });
    setDirtyDomains(true);
  };

  const addDomain = () => {
    setDomains((prev) => [...prev, { id: '', name: '', description: '' }]);
    setDirtyDomains(true);
  };

  const removeDomain = (index: number) => {
    setDomains((prev) => prev.filter((_, i) => i !== index));
    setDirtyDomains(true);
  };

  const handleQuestionFieldChange = (index: number, key: keyof Question, value: any) => {
    setQuestions((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [key]: value };
      return next;
    });
    setDirtyQuestions(true);
  };

  const handleOptionChange = (questionIndex: number, optionIndex: number, key: 'label' | 'value' | 'score', value: string) => {
    setQuestions((prev) => {
      const next = [...prev];
      const question = next[questionIndex];
      const options = [...question.options];
      const option = { ...options[optionIndex], [key]: key === 'score' ? Number(value) : value };
      options[optionIndex] = option;
      next[questionIndex] = { ...question, options };
      return next;
    });
    setDirtyQuestions(true);
  };

  const addOption = (questionIndex: number) => {
    setQuestions((prev) => {
      const next = [...prev];
      const question = next[questionIndex];
      next[questionIndex] = { ...question, options: [...question.options, defaultOption()] };
      return next;
    });
    setDirtyQuestions(true);
  };

  const removeOption = (questionIndex: number, optionIndex: number) => {
    setQuestions((prev) => {
      const next = [...prev];
      const question = next[questionIndex];
      next[questionIndex] = { ...question, options: question.options.filter((_, idx) => idx !== optionIndex) };
      return next;
    });
    setDirtyQuestions(true);
  };

  const addQuestion = () => {
    const nextId = `new-${Date.now()}`;
    setQuestions((prev) => [
      {
        id: nextId,
        prompt: 'New question',
        inputType: 'radio',
        weight: 1,
        domainIds: [],
        category: 'Uncategorised',
        options: [
          { value: 'yes', label: 'Yes', score: 1 },
          { value: 'no', label: 'No', score: 0 }
        ]
      },
      ...prev
    ]);
    setDirtyQuestions(true);
    setTab('questions');
  };

  const removeQuestion = (index: number) => {
    setQuestions((prev) => prev.filter((_, i) => i !== index));
    setDirtyQuestions(true);
  };

  const dirty = dirtyDomains || dirtyQuestions;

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

        <Tabs value={tab} onChange={(_, value) => setTab(value)}>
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
              <Stack spacing={2}>
                <Stack direction="row" spacing={1}>
                  <Button startIcon={<AddCircleOutlineIcon />} variant="outlined" onClick={addDomain}>
                    Add domain
                  </Button>
                  {dirtyDomains && <Chip label="Unsaved" color="warning" size="small" />}
                </Stack>
                <Stack spacing={2}>
                  {domains.map((domain, index) => (
                    <Paper key={`${domain.id}-${index}`} variant="outlined" sx={{ p: 2 }}>
                      <Stack spacing={1.5}>
                        <Stack direction="row" justifyContent="space-between" alignItems="center">
                          <Typography variant="subtitle1" fontWeight={600}>
                            Domain {index + 1}
                          </Typography>
                          <IconButton onClick={() => removeDomain(index)} size="small" color="error" aria-label="Remove domain">
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </Stack>
                        <Stack spacing={1}>
                          <TextField
                            label="ID"
                            size="small"
                            value={domain.id}
                            onChange={(event) => handleDomainFieldChange(index, 'id', event.target.value)}
                          />
                          <TextField
                            label="Name"
                            size="small"
                            value={domain.name}
                            onChange={(event) => handleDomainFieldChange(index, 'name', event.target.value)}
                          />
                          <TextField
                            label="Description"
                            size="small"
                            multiline
                            minRows={2}
                            value={domain.description}
                            onChange={(event) => handleDomainFieldChange(index, 'description', event.target.value)}
                          />
                        </Stack>
                      </Stack>
                    </Paper>
                  ))}
                </Stack>
              </Stack>
            )}

            {tab === 'questions' && (
              <Stack spacing={2}>
                <Stack direction="row" spacing={1} alignItems="center">
                  <Button startIcon={<AddCircleOutlineIcon />} variant="outlined" onClick={addQuestion}>
                    Add question
                  </Button>
                  {dirtyQuestions && <Chip label="Unsaved" color="warning" size="small" />}
                </Stack>
                <Stack spacing={2}>
                  {questions.map((question, index) => (
                    <Paper key={question.id} variant="outlined" sx={{ p: 2 }}>
                      <Stack spacing={1.5}>
                        <Stack direction="row" justifyContent="space-between" alignItems="center">
                          <Typography variant="subtitle1" fontWeight={600}>
                            {question.id || `Question ${index + 1}`}
                          </Typography>
                          <IconButton onClick={() => removeQuestion(index)} size="small" color="error" aria-label="Remove question">
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </Stack>
                        <Stack spacing={1}>
                          <TextField
                            label="ID"
                            size="small"
                            value={question.id}
                            onChange={(event) => handleQuestionFieldChange(index, 'id', event.target.value)}
                          />
                          <TextField
                            label="Prompt"
                            size="small"
                            multiline
                            minRows={3}
                            value={question.prompt}
                            onChange={(event) => handleQuestionFieldChange(index, 'prompt', event.target.value)}
                          />
                          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
                            <Select
                              size="small"
                              value={question.inputType}
                              onChange={(event) => handleQuestionFieldChange(index, 'inputType', event.target.value as Question['inputType'])}
                              sx={{ minWidth: 140 }}
                            >
                              <MenuItem value="radio">Radio</MenuItem>
                              <MenuItem value="dropdown">Dropdown</MenuItem>
                            </Select>
                            <TextField
                              label="Weight"
                              size="small"
                              type="number"
                              value={question.weight}
                              onChange={(event) => handleQuestionFieldChange(index, 'weight', Number(event.target.value))}
                              sx={{ width: { xs: '100%', sm: 120 } }}
                            />
                            <TextField
                              label="Category"
                              size="small"
                              value={question.category ?? ''}
                              onChange={(event) => handleQuestionFieldChange(index, 'category', event.target.value)}
                              fullWidth
                            />
                          </Stack>
                          <TextField
                            label="Domain IDs (comma separated; leave blank for all)"
                            size="small"
                            value={question.domainIds.join(', ')}
                            onChange={(event) =>
                              handleQuestionFieldChange(
                                index,
                                'domainIds',
                                event.target.value
                                  .split(',')
                                  .map((id) => id.trim())
                                  .filter(Boolean)
                              )
                            }
                          />
                        </Stack>

                        <Stack spacing={1}>
                          <Typography variant="subtitle2" fontWeight={600}>
                            Options
                          </Typography>
                          <Stack spacing={1}>
                            {question.options.map((option, optionIndex) => (
                              <Stack key={`${question.id}-option-${optionIndex}`} direction={{ xs: 'column', sm: 'row' }} spacing={1} alignItems="flex-start">
                                <TextField
                                  label="Value"
                                  size="small"
                                  value={option.value}
                                  onChange={(event) => handleOptionChange(index, optionIndex, 'value', event.target.value)}
                                  sx={{ width: { xs: '100%', sm: 160 } }}
                                />
                                <TextField
                                  label="Label"
                                  size="small"
                                  value={option.label}
                                  onChange={(event) => handleOptionChange(index, optionIndex, 'label', event.target.value)}
                                  fullWidth
                                />
                                <TextField
                                  label="Score"
                                  size="small"
                                  type="number"
                                  value={option.score}
                                  onChange={(event) => handleOptionChange(index, optionIndex, 'score', event.target.value)}
                                  sx={{ width: { xs: '100%', sm: 120 } }}
                                />
                                <IconButton onClick={() => removeOption(index, optionIndex)} size="small" color="error" aria-label="Remove option">
                                  <DeleteIcon fontSize="small" />
                                </IconButton>
                              </Stack>
                            ))}
                            <Button startIcon={<AddCircleOutlineIcon />} size="small" onClick={() => addOption(index)}>
                              Add option
                            </Button>
                          </Stack>
                        </Stack>
                      </Stack>
                    </Paper>
                  ))}
                </Stack>
              </Stack>
            )}
          </>
        )}
      </Stack>
    </Container>
  );
};

export default AdminApp;
