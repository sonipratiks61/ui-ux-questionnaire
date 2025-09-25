
import { useCallback, useEffect, useMemo, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Container from '@mui/material/Container';
import Divider from '@mui/material/Divider';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import InputLabel from '@mui/material/InputLabel';
import LinearProgress from '@mui/material/LinearProgress';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import Select from '@mui/material/Select';
import Slider from '@mui/material/Slider';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import questionsData from './data/questions.json';
import domainsData from './data/domains.json';
import categoriesData from './data/categories.json';
import componentsData from './data/components.json';
import measuresData from './data/measures.json';
import type { Category, Component, Domain, Measure, Question } from './types';
import {
  buildDomainLookups,
  getInitialWeights,
  getQuestionsForDomain
} from './utils/questionnaire';

const DEFAULT_RATING = 10;
const UNCATEGORISED_ID = 'uncategorised';
const UNCATEGORISED_LABEL = 'Uncategorised';

const questions = questionsData as Question[];
const domains = domainsData as Domain[];
const categories = categoriesData as Category[];
const components = componentsData as Component[];
const measures = measuresData as Measure[];

type Response = {
  answer: string;
  rating: number;
};

type ResultRow = {
  questionId: string;
  prompt: string;
  componentId?: string | null;
  componentName: string;
  measureId?: string | null;
  measureName: string;
  categoryId: string;
  categoryName: string;
  questionWeight: number;
  selectedLabel: string;
  rating: number;
  weightedScore: number;
  maxWeightedScore: number;
};

type GroupedQuestion = {
  categoryId: string;
  categoryName: string;
  questions: Question[];
};
const sliderMarks = [
  { value: 0, label: '0' },
  { value: 5, label: '5' },
  { value: 10, label: '10' }
];

const { map: domainQuestionMap, counts: domainQuestionCounts } = buildDomainLookups(questions, domains);

const categoryMap = new Map<string, Category>();
categories.forEach((category) => categoryMap.set(category.id, category));

const componentMap = new Map<string, Component>();
components.forEach((component) => componentMap.set(component.id, component));

const measureMap = new Map<string, Measure>();
measures.forEach((measure) => measureMap.set(measure.id, measure));

const resolveInitialDomain = (): string => {
  const requested = new URLSearchParams(window.location.search).get('domain') ?? '';
  if (requested && domains.some((domain) => domain.id === requested)) {
    return requested;
  }
  return domains[0]?.id ?? '';
};

const toResultRow = (
  question: Question,
  weight: number,
  response: Response | undefined
): ResultRow => {
  const selectedOption = question.options.find((opt) => opt.value === response?.answer);
  const optionScore = selectedOption?.score ?? 0;
  const rating = response?.rating ?? DEFAULT_RATING;
  const maxOptionScore = question.options.reduce((max, option) => (option.score > max ? option.score : max), 0);
  const categoryId = question.categoryId ?? UNCATEGORISED_ID;
  const categoryName = question.categoryId ? categoryMap.get(question.categoryId)?.name ?? UNCATEGORISED_LABEL : UNCATEGORISED_LABEL;

  const componentId = question.componentId ?? null;
  const measureId = question.measureId ?? null;
  const componentName = componentId ? componentMap.get(componentId)?.name ?? '' : '';
  const measureName = measureId ? measureMap.get(measureId)?.name ?? '' : '';

  return {
    questionId: question.id,
    prompt: question.prompt,
    componentId,
    componentName,
    measureId,
    measureName,
    categoryId,
    categoryName,
    questionWeight: weight,
    selectedLabel: selectedOption?.label ?? 'No answer provided',
    rating,
    weightedScore: Math.round(weight * optionScore * rating * 100) / 100,
    maxWeightedScore: Math.round(weight * maxOptionScore * DEFAULT_RATING * 100) / 100
  };
};

const groupQuestionsByCategory = (domainQuestions: Question[]): GroupedQuestion[] => {
  const map = new Map<string, GroupedQuestion>();
  const order: string[] = [];

  domainQuestions.forEach((question) => {
    const categoryId = question.categoryId ?? UNCATEGORISED_ID;
    if (!map.has(categoryId)) {
      const categoryName = question.categoryId ? categoryMap.get(question.categoryId)?.name ?? UNCATEGORISED_LABEL : UNCATEGORISED_LABEL;
      map.set(categoryId, { categoryId, categoryName, questions: [] });
      order.push(categoryId);
    }
    map.get(categoryId)!.questions.push(question);
  });

  return order.map((id) => map.get(id)!).filter(Boolean);
};

const resolveResultsEndpoint = (): string => {
  const envValue = import.meta.env.VITE_RESULTS_ENDPOINT?.trim();
  if (envValue) {
    return envValue;
  }

  if (typeof window !== 'undefined') {
    const runtimeValue = window.QUESTIONNAIRE_RESULTS_ENDPOINT?.trim();
    if (runtimeValue) {
      return runtimeValue;
    }
  }

  return '';
};

const QuestionnaireApp = () => {
  const [currentStep, setCurrentStep] = useState<'form' | 'results'>('form');
  const [selectedDomainId] = useState(() => resolveInitialDomain());
  const [responses, setResponses] = useState<Record<string, Response>>({});
  const [weights, setWeights] = useState<Record<string, number>>({});
  const [error, setError] = useState('');

  const resultsEndpoint = useMemo(() => resolveResultsEndpoint(), []);

  const selectedDomain = useMemo(
    () => domains.find((domain) => domain.id === selectedDomainId),
    [selectedDomainId]
  );

  const domainQuestions = useMemo(
    () => getQuestionsForDomain(selectedDomainId, domainQuestionMap),
    [selectedDomainId]
  );

  const groupedQuestions = useMemo(() => groupQuestionsByCategory(domainQuestions), [domainQuestions]);

  useEffect(() => {
    if (!selectedDomainId) {
      setWeights({});
      setResponses({});
      return;
    }

    const defaults = getInitialWeights(domainQuestions);
    setWeights(defaults);
    setResponses({});
    setError('');
    setCurrentStep('form');

    const url = new URL(window.location.href);
    if (selectedDomainId) {
      url.searchParams.set('domain', selectedDomainId);
    } else {
      url.searchParams.delete('domain');
    }
    window.history.replaceState({}, '', url);
  }, [selectedDomainId, domainQuestions]);

  const results = useMemo(
    () =>
      domainQuestions.map((question) =>
        toResultRow(question, weights[question.id] ?? question.weight, responses[question.id])
      ),
    [domainQuestions, responses, weights]
  );

  const totalScore = useMemo(
    () => results.reduce((sum, row) => sum + row.weightedScore, 0),
    [results]
  );

  const maxScore = useMemo(
    () => results.reduce((sum, row) => sum + row.maxWeightedScore, 0),
    [results]
  );

  const submitResults = useCallback(async () => {
    if (!resultsEndpoint || !selectedDomain) {
      return;
    }

    const payload = {
      domain: {
        id: selectedDomain.id,
        name: selectedDomain.name,
        description: selectedDomain.description
      },
      scores: {
        total: totalScore,
        max: maxScore
      },
      responses: results.map((row) => ({
        questionId: row.questionId,
        prompt: row.prompt,
        componentId: row.componentId ?? null,
        componentName: row.componentName,
        measureId: row.measureId ?? null,
        measureName: row.measureName,
        categoryId: row.categoryId,
        categoryName: row.categoryName,
        weight: row.questionWeight,
        rating: row.rating,
        weightedScore: row.weightedScore,
        maxWeightedScore: row.maxWeightedScore,
        answerLabel: row.selectedLabel,
        answerValue: responses[row.questionId]?.answer ?? ''
      })),
      submittedAt: new Date().toISOString()
    };

    try {
      await fetch(resultsEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });
    } catch (error) {
      console.error('Failed to submit questionnaire results', error);
    }
  }, [resultsEndpoint, selectedDomain, results, totalScore, maxScore, responses]);

  const isComplete = domainQuestions.length > 0 && domainQuestions.every((question) => {
    const response = responses[question.id];
    return !!response?.answer && response.rating >= 0;
  });

  const handleAnswerChange = (questionId: string, answer: string) => {
    setResponses((prev) => ({
      ...prev,
      [questionId]: {
        answer,
        rating: prev[questionId]?.rating ?? DEFAULT_RATING
      }
    }));
  };

  const handleRatingChange = (questionId: string, rating: number) => {
    setResponses((prev) => ({
      ...prev,
      [questionId]: {
        answer: prev[questionId]?.answer ?? '',
        rating
      }
    }));
  };

  const handleWeightChange = (questionId: string, value: number) => {
    setWeights((prev) => ({
      ...prev,
      [questionId]: Number.isFinite(value) && value >= 0 ? value : prev[questionId] ?? 0
    }));
  };

  const handleSubmit = () => {
    if (!selectedDomain) {
      setError('No domain available. Reopen the extension popup to choose one.');
      return;
    }
    if (!isComplete) {
      setError('Please answer every question before submitting.');
      return;
    }
    setError('');
    void submitResults();
    setCurrentStep('results');
  };

  const handleClearResponses = () => {
    setResponses({});
    setError('');
  };

  const handleResetWeights = () => {
    const defaults = getInitialWeights(domainQuestions);
    setWeights(defaults);
  };

  const handleEditResponses = () => {
    setCurrentStep('form');
  };

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Paper
        elevation={0}
        sx={{
          borderRadius: 4,
          overflow: 'hidden',
          border: '1px solid',
          borderColor: 'primary.100',
          boxShadow: '0 12px 32px rgba(103, 58, 183, 0.12)'
        }}
      >
        <Box
          sx={{
            px: 3,
            py: 2.5,
            bgcolor: 'primary.main',
            color: 'primary.contrastText',
            backgroundImage: 'linear-gradient(135deg, #673ab7 0%, #512da8 100%)'
          }}
        >
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} justifyContent="space-between">
            <Box>
              <Typography variant="h6" fontWeight={600}>
                Experience audit
              </Typography>
              <Typography variant="body2" color="rgba(255,255,255,0.85)">
                Compact review with editable weights and instant scoring.
              </Typography>
            </Box>
            {selectedDomain && (
              <Chip label={selectedDomain.name} color="secondary" sx={{ backgroundColor: 'rgba(255,255,255,0.16)' }} />
            )}
          </Stack>
        </Box>

        <Box sx={{ p: 3, backgroundColor: '#fff' }}>
          <Stack spacing={3}>
            <Stack spacing={1.5}>
              <Typography variant="h5" fontWeight={600}>
                Configure your checklist
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Weights are editable per question. Ratings default to 10 to reflect a best-case assessment.
              </Typography>
            </Stack>

            <Stack spacing={0.5}>
              <Typography variant="subtitle2" color="text.secondary">
                Domain
              </Typography>
              <Paper variant="outlined" sx={{ px: 2, py: 1.25, borderRadius: 2 }}>
                <Stack direction="row" spacing={1} alignItems="center">
                  <Typography variant="body2" sx={{ flexGrow: 1 }}>
                    {selectedDomain?.name ?? 'Domain unavailable'}
                  </Typography>
                  {selectedDomain && (
                    <Chip size="small" label={`${domainQuestionCounts[selectedDomain.id] ?? 0} Qs`} variant="outlined" color="default" />
                  )}
                </Stack>
              </Paper>
              <Typography variant="caption" color="text.secondary">
                Domain is fixed for this checklist.
              </Typography>
            </Stack>

            {currentStep === 'form' && selectedDomain && (
              <Stack spacing={3}>
                {!groupedQuestions.length && (
                  <Alert severity="info">No questions are configured for this domain yet.</Alert>
                )}

                <Stack spacing={2.5}>
                  {groupedQuestions.map((section) => (
                    <Stack key={section.categoryId} spacing={1.5}>
                      <Typography variant="h6" fontWeight={600}>
                        {section.categoryName}
                      </Typography>
                      <Stack spacing={2.5}>
                        {section.questions.map((question) => (
                          <QuestionCard
                            key={question.id}
                            question={question}
                            response={responses[question.id]}
                            weight={weights[question.id] ?? question.weight}
                            onAnswerChange={handleAnswerChange}
                            onRatingChange={handleRatingChange}
                            onWeightChange={handleWeightChange}
                          />
                        ))}
                      </Stack>
                    </Stack>
                  ))}
                </Stack>

                {error && <Alert severity="warning">{error}</Alert>}

                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} justifyContent="flex-end">
                  <Button variant="text" onClick={handleClearResponses}>
                    Clear answers
                  </Button>
                  <Button variant="text" onClick={handleResetWeights}>
                    Reset weights
                  </Button>
                  <Button variant="contained" onClick={handleSubmit} disabled={!isComplete}>
                    Submit responses
                  </Button>
                </Stack>
              </Stack>
            )}

            {currentStep === 'results' && (
              <Stack spacing={2.5}>
                <SummaryCard total={totalScore} max={maxScore} />
                <ResultsTable rows={results} total={totalScore} maxScore={maxScore} />
                <Divider />
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} justifyContent="flex-end">
                  <Button variant="text" onClick={handleEditResponses}>
                    Edit answers
                  </Button>
                </Stack>
              </Stack>
            )}

            {!selectedDomain && (
              <Alert severity="info">No domain is available for this checklist.</Alert>
            )}
          </Stack>
        </Box>
      </Paper>
    </Container>
  );
};
const SummaryCard = ({ total, max }: { total: number; max: number }) => {
  const percent = max > 0 ? Math.min((total / max) * 100, 100) : 0;

  return (
    <Paper
      variant="outlined"
      sx={{
        p: 2.5,
        borderRadius: 3,
        display: 'flex',
        alignItems: 'center',
        gap: 3,
        flexWrap: 'wrap'
      }}
    >
      <Box sx={{ position: 'relative', display: 'inline-flex' }}>
        <CircularProgress
          variant="determinate"
          value={percent}
          size={88}
          thickness={5}
          color={percent >= 70 ? 'success' : percent >= 40 ? 'warning' : 'error'}
        />
        <Box
          sx={{
            top: 0,
            left: 0,
            bottom: 0,
            right: 0,
            position: 'absolute',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <Typography variant="subtitle1" fontWeight={700}>
            {percent.toFixed(0)}%
          </Typography>
        </Box>
      </Box>

      <Stack spacing={1} sx={{ minWidth: { xs: '100%', sm: 240 }, flexGrow: 1 }}>
        <Typography variant="subtitle1" fontWeight={600}>
          Overall score
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {total.toFixed(2)} out of {max.toFixed(2)} total points.
        </Typography>
        <LinearProgress
          variant="determinate"
          value={percent}
          sx={{ height: 6, borderRadius: 3, bgcolor: 'grey.100' }}
          color={percent >= 70 ? 'success' : percent >= 40 ? 'warning' : 'error'}
        />
      </Stack>
    </Paper>
  );
};

const QuestionCard = ({
  question,
  response,
  weight,
  onAnswerChange,
  onRatingChange,
  onWeightChange
}: {
  question: Question;
  response: Response | undefined;
  weight: number;
  onAnswerChange: (questionId: string, answer: string) => void;
  onRatingChange: (questionId: string, rating: number) => void;
  onWeightChange: (questionId: string, weight: number) => void;
}) => {
  const ratingValue = response?.rating ?? DEFAULT_RATING;

  return (
    <Paper
      variant="outlined"
      sx={{
        p: 2,
        borderRadius: 3,
        backgroundColor: 'background.paper',
        borderColor: 'grey.200'
      }}
    >
      <Stack spacing={2}>
        <Stack spacing={1}>
          <Typography variant="subtitle1" fontWeight={600}>
            {question.prompt}
          </Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} alignItems={{ xs: 'flex-start', sm: 'center' }}>
            <TextField
              label="Weight"
              type="number"
              size="small"
              value={weight}
              inputProps={{ step: 0.1, min: 0 }}
              onChange={(event) => onWeightChange(question.id, parseFloat(event.target.value))}
            />
            <Typography variant="caption" color="text.secondary">
              Adjust the importance of this question before rating.
            </Typography>
          </Stack>
        </Stack>

        {question.inputType === 'radio' ? (
          <FormControl>
            <RadioGroup
              value={response?.answer ?? ''}
              onChange={(event) => onAnswerChange(question.id, event.target.value)}
            >
              {question.options.map((option) => (
                <FormControlLabel key={option.value} value={option.value} control={<Radio />} label={option.label} />
              ))}
            </RadioGroup>
          </FormControl>
        ) : (
          <FormControl fullWidth>
            <InputLabel id={`${question.id}-select-label`}>Select an answer</InputLabel>
            <Select
              labelId={`${question.id}-select-label`}
              value={response?.answer ?? ''}
              label="Select an answer"
              onChange={(event) => onAnswerChange(question.id, event.target.value)}
            >
              {question.options.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        )}

        <Box>
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Typography variant="body2" fontWeight={500}>
              Rating (out of 10)
            </Typography>
            <Chip label={ratingValue} size="small" color="primary" variant="outlined" />
          </Stack>
          <Slider
            sx={{ mt: 1 }}
            value={ratingValue}
            min={0}
            max={10}
            step={1}
            marks={sliderMarks}
            valueLabelDisplay="auto"
            onChange={(_, value) => onRatingChange(question.id, value as number)}
          />
        </Box>
      </Stack>
    </Paper>
  );
};

const ResultsTable = ({ rows, total, maxScore }: { rows: ResultRow[]; total: number; maxScore: number }) => (
  <Stack spacing={2}>
    <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 3 }}>
      <Table size="small" sx={{ '& th, & td': { whiteSpace: 'nowrap' } }}>
        <TableHead>
          <TableRow>
            <TableCell>Category</TableCell>
            <TableCell>Question</TableCell>
            <TableCell>Selected answer</TableCell>
            <TableCell align="right">Weight</TableCell>
            <TableCell align="right">Rating</TableCell>
            <TableCell align="right">Weighted score</TableCell>
            <TableCell align="right">Max score</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.questionId} hover sx={{ '& td': { py: 1 } }}>
              <TableCell>
                <Typography variant="caption" color="text.secondary">
                  {row.categoryName}
                </Typography>
              </TableCell>
              <TableCell sx={{ maxWidth: 220 }}>
                <Tooltip title={row.prompt} placement="top-start">
                  <Typography variant="body2" noWrap>
                    {row.prompt}
                  </Typography>
                </Tooltip>
              </TableCell>
              <TableCell>
                <Typography variant="body2">{row.selectedLabel}</Typography>
              </TableCell>
              <TableCell align="right">
                <Typography variant="body2">{row.questionWeight.toFixed(2)}</Typography>
              </TableCell>
              <TableCell align="right">
                <Typography variant="body2">{row.rating.toFixed(0)}</Typography>
              </TableCell>
              <TableCell align="right">
                <Typography variant="body2" fontWeight={600}>
                  {row.weightedScore.toFixed(2)}
                </Typography>
              </TableCell>
              <TableCell align="right">
                <Typography variant="body2">{row.maxWeightedScore.toFixed(2)}</Typography>
              </TableCell>
            </TableRow>
          ))}
          <TableRow>
            <TableCell colSpan={5} align="right">
              <Typography variant="subtitle2">Total</Typography>
            </TableCell>
            <TableCell align="right">
              <Typography variant="subtitle1" fontWeight={700}>
                {total.toFixed(2)}
              </Typography>
            </TableCell>
            <TableCell align="right">
              <Typography variant="subtitle1" fontWeight={700}>
                {maxScore.toFixed(2)}
              </Typography>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </TableContainer>
  </Stack>
);

export default QuestionnaireApp;
