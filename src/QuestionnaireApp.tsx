
import { useCallback, useEffect, useMemo, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import DownloadIcon from '@mui/icons-material/Download';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Container from '@mui/material/Container';
import Divider from '@mui/material/Divider';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormLabel from '@mui/material/FormLabel';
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
import * as XLSX from 'xlsx';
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

const resolveInitialDomain = (): string => {
  try {
    const requested = new URLSearchParams(window.location.search).get('domain') ?? '';
    if (requested && domains.some((d) => d.id === requested)) return requested;
  } catch {}
  return domains[0]?.id ?? '';
};

type Device = 'desktop' | 'mobile';

type Response = {
  desktopAnswer: string;
  mobileAnswer: string;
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
  rating: number;
  desktop: {
    answerValue: string;
    answerLabel: string;
    score: number;
    weightedScore: number;
  };
  mobile: {
    answerValue: string;
    answerLabel: string;
    score: number;
    weightedScore: number;
  };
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



const resolveInitialSiteUrl = (): string => {
  const requested = new URLSearchParams(window.location.search).get('site') ?? '';
  return requested;
};

const gradeFromScore = (score: number): string => {
  if (score >= 0.85) return 'A';
  if (score >= 0.65) return 'B';
  if (score >= 0.45) return 'C';
  if (score >= 0.25) return 'D';
  return 'E';
};

const toResultRow = (
  question: Question,
  weight: number,
  response: Response | undefined
): ResultRow => {
  const desktopAnswer = response?.desktopAnswer ?? '';
  const mobileAnswer = response?.mobileAnswer ?? '';
  const rating = response?.rating ?? DEFAULT_RATING;

  const desktopOption = question.options.find((opt) => opt.value === desktopAnswer);
  const mobileOption = question.options.find((opt) => opt.value === mobileAnswer);

  const desktopScore = desktopOption?.score ?? 0;
  const mobileScore = mobileOption?.score ?? 0;
  const desktopLabel = desktopOption?.label ?? 'No answer selected';
  const mobileLabel = mobileOption?.label ?? 'No answer selected';
  const desktopWeightedScore = Math.round(weight * desktopScore * rating * 100) / 100;
  const mobileWeightedScore = Math.round(weight * mobileScore * rating * 100) / 100;

  const maxOptionScore = question.options.reduce((max, option) => (option.score > max ? option.score : max), 0);
  const categoryId = question.categoryId ?? UNCATEGORISED_ID;
  const categoryName = question.categoryId ? categoryMap.get(question.categoryId)?.name ?? UNCATEGORISED_LABEL : UNCATEGORISED_LABEL;
  const componentId = question.componentId ?? null;
  const measureId = question.measureId ?? null;

  return {
    questionId: question.id,
    prompt: question.prompt,
    componentId,
    componentName: componentId ? componentMap.get(componentId)?.name ?? '' : '',
    measureId,
    measureName: measureId ? measureMap.get(measureId)?.name ?? '' : '',
    categoryId,
    categoryName,
    questionWeight: weight,
    rating,
    desktop: {
      answerValue: desktopAnswer,
      answerLabel: desktopLabel,
      score: desktopScore,
      weightedScore: desktopWeightedScore
    },
    mobile: {
      answerValue: mobileAnswer,
      answerLabel: mobileLabel,
      score: mobileScore,
      weightedScore: mobileWeightedScore
    },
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
  const [selectedDomainId, setSelectedDomainId] = useState(() => resolveInitialDomain());
  const [siteUrl, setSiteUrl] = useState(() => resolveInitialSiteUrl());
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
    if (siteUrl) { url.searchParams.set('site', siteUrl); } else { url.searchParams.delete('site'); }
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

  const totals = useMemo(
    () =>
      results.reduce(
        (acc, row) => ({
          desktop: acc.desktop + row.desktop.weightedScore,
          mobile: acc.mobile + row.mobile.weightedScore
        }),
        { desktop: 0, mobile: 0 }
      ),
    [results]
  );

  const totalDesktopScore = totals.desktop;
  const totalMobileScore = totals.mobile;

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
        desktop: totalDesktopScore,
        mobile: totalMobileScore,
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
        desktop: row.desktop,
        mobile: row.mobile,
        maxWeightedScore: row.maxWeightedScore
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
  }, [resultsEndpoint, selectedDomain, results, totalDesktopScore, totalMobileScore, maxScore]);

  const isComplete = domainQuestions.length > 0 && domainQuestions.every((question) => {
    const response = responses[question.id];
    return !!response?.desktopAnswer && !!response?.mobileAnswer && response.rating >= 0;
  });

  const handleAnswerChange = (questionId: string, answer: string, device: Device) => {
    setResponses((prev) => ({
      ...prev,
      [questionId]: {
        desktopAnswer: device === 'desktop' ? answer : prev[questionId]?.desktopAnswer ?? '',
        mobileAnswer: device === 'mobile' ? answer : prev[questionId]?.mobileAnswer ?? '',
        rating: prev[questionId]?.rating ?? DEFAULT_RATING
      }
    }));
  };

  const handleRatingChange = (questionId: string, rating: number) => {
    setResponses((prev) => ({
      ...prev,
      [questionId]: {
        desktopAnswer: prev[questionId]?.desktopAnswer ?? '',
        mobileAnswer: prev[questionId]?.mobileAnswer ?? '',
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

  const handleDownload = () => {
    if (!results.length) return;

    const headers = [
      'Question',
      'Module',
      'Measure',
      'Selected mobile option',
      'Mobile score',
      'Mobile grade',
      'Comment Mobile',
      'Selected desktop option',
      'Desktop score',
      'Desktop grade',
      'Comment Desktop',
      'Suggestions'
    ];

    const rowsForExport = results.map((row) => ({
      Question: row.prompt,
      Module: row.componentName || '',
      Measure: row.measureName || '',
      'Selected mobile option': row.mobile.answerLabel,
      'Mobile score': row.mobile.score.toFixed(2),
      'Mobile grade': gradeFromScore(row.mobile.score),
      'Comment Mobile': '',
      'Selected desktop option': row.desktop.answerLabel,
      'Desktop score': row.desktop.score.toFixed(2),
      'Desktop grade': gradeFromScore(row.desktop.score),
      'Comment Desktop': '',
      Suggestions: ''
    }));

    const worksheet = XLSX.utils.json_to_sheet(rowsForExport, { header: headers });
    worksheet['!cols'] = headers.map(() => ({ wch: 28 }));
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Results');

    const safeDomainName = selectedDomain?.name?.replace(/[^a-z0-9]+/gi, '_') ?? 'results';
    const timestamp = new Date().toISOString().slice(0, 10);
    XLSX.writeFile(workbook, `${safeDomainName}_questionnaire_${timestamp}.xlsx`);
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
            <TextField
              size="small"
              label="Site URL (optional)"
              placeholder="https://example.com"
              value={siteUrl}
              onChange={(e) => setSiteUrl(e.target.value)}
              fullWidth
            />
<FormControl fullWidth>
              <InputLabel id="questionnaire-domain-select-label">Domain</InputLabel>
              <Select
                size="small"
                labelId="questionnaire-domain-select-label"
                value={selectedDomainId}
                label="Domain"
                onChange={(event) => setSelectedDomainId(event.target.value as string)}
              >
                {domains.map((domain) => (
                  <MenuItem key={domain.id} value={domain.id}>
                    {domain.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            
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
                <SummaryCard totals={{ desktop: totalDesktopScore, mobile: totalMobileScore }} max={maxScore} />
                <ResultsTable rows={results} totals={{ desktop: totalDesktopScore, mobile: totalMobileScore }} maxScore={maxScore} />
                <Divider />
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} justifyContent="flex-end">
                  <Button
                    variant="outlined"
                    startIcon={<DownloadIcon />}
                    onClick={handleDownload}
                  >
                    Download XLSX
                  </Button>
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
const SummaryCard = ({ totals, max }: { totals: { desktop: number; mobile: number }; max: number }) => {
  const renderDevice = (label: string, score: number) => {
    const percent = max > 0 ? Math.min((score / max) * 100, 100) : 0;
    const color: 'success' | 'warning' | 'error' = percent >= 70 ? 'success' : percent >= 40 ? 'warning' : 'error';

    return (
      <Stack spacing={1.5} alignItems="center" sx={{ minWidth: { xs: '100%', sm: 180 } }}>
        <Box sx={{ position: 'relative', display: 'inline-flex' }}>
          <CircularProgress variant="determinate" value={percent} size={72} thickness={5} color={color} />
          <Box
            sx={{
              position: 'absolute',
              top: 0,
              left: 0,
              bottom: 0,
              right: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <Typography variant="subtitle2" fontWeight={700}>
              {percent.toFixed(0)}%
            </Typography>
          </Box>
        </Box>
        <Stack spacing={0.5} alignItems="center" sx={{ width: '100%' }}>
          <Typography variant="subtitle1" fontWeight={600}>
            {label}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {score.toFixed(2)} of {max.toFixed(2)} points
          </Typography>
          <LinearProgress
            variant="determinate"
            value={percent}
            sx={{ width: '100%', height: 6, borderRadius: 3, bgcolor: 'grey.100' }}
            color={color}
          />
        </Stack>
      </Stack>
    );
  };

  return (
    <Paper
      variant="outlined"
      sx={{
        p: 2.5,
        borderRadius: 3,
        display: 'flex',
        alignItems: 'stretch',
        gap: 3,
        flexWrap: { xs: 'wrap', md: 'nowrap' }
      }}
    >
      {renderDevice('Desktop', totals.desktop)}
      {renderDevice('Mobile', totals.mobile)}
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
  onAnswerChange: (questionId: string, answer: string, device: Device) => void;
  onRatingChange: (questionId: string, rating: number) => void;
  onWeightChange: (questionId: string, weight: number) => void;
}) => {
  const ratingValue = response?.rating ?? DEFAULT_RATING;

  const renderSelector = (device: Device) => {
    const deviceLabel = device === 'desktop' ? 'Desktop' : 'Mobile';
    const value = device === 'desktop' ? response?.desktopAnswer ?? '' : response?.mobileAnswer ?? '';

    if (question.inputType === 'radio') {
      return (
        <FormControl component="fieldset" sx={{ flex: 1, minWidth: { sm: 220 } }}>
          <FormLabel component="legend">{deviceLabel}</FormLabel>
          <RadioGroup
            name={`${question.id}-${device}-options`}
            value={value}
            onChange={(event) => onAnswerChange(question.id, event.target.value, device)}
          >
            {question.options.map((option) => (
              <FormControlLabel
                key={`${device}-${option.value}`}
                value={option.value}
                control={<Radio />}
                label={option.label}
              />
            ))}
          </RadioGroup>
        </FormControl>
      );
    }

    return (
      <FormControl fullWidth sx={{ flex: 1 }}>
        <InputLabel id={`${question.id}-${device}-select-label`}>{`${deviceLabel} answer`}</InputLabel>
          <Select
            size="small"
          labelId={`${question.id}-${device}-select-label`}
          value={value}
          label={`${deviceLabel} answer`}
          onChange={(event) => onAnswerChange(question.id, event.target.value as string, device)}
        >
          {question.options.map((option) => (
            <MenuItem key={`${device}-${option.value}`} value={option.value}>
              {option.label}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
    );
  };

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

        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
          {renderSelector('desktop')}
          {renderSelector('mobile')}
        </Stack>

        <Box>
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Typography variant="body2" fontWeight={500}>
              Rating (out of 10)
            </Typography>
            <Chip label={ratingValue} size="small" color="primary" variant="outlined" />
          </Stack>
          <Slider size="small"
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

const ResultsTable = ({
  rows,
  totals,
  maxScore
}: {
  rows: ResultRow[];
  totals: { desktop: number; mobile: number };
  maxScore: number;
}) => (
  <Stack spacing={2}>
    <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 3 }}>
      <Table size="small" sx={{ '& th, & td': { whiteSpace: 'nowrap' } }}>
        <TableHead>
          <TableRow>
            <TableCell>Category</TableCell>
            <TableCell>Question</TableCell>
            <TableCell>Desktop answer</TableCell>
            <TableCell>Mobile answer</TableCell>
            <TableCell align="right">Weight</TableCell>
            <TableCell align="right">Rating</TableCell>
            <TableCell align="right">Desktop score</TableCell>
            <TableCell align="right">Mobile score</TableCell>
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
                <Typography variant="body2">{row.desktop.answerLabel}</Typography>
              </TableCell>
              <TableCell>
                <Typography variant="body2">{row.mobile.answerLabel}</Typography>
              </TableCell>
              <TableCell align="right">
                <Typography variant="body2">{row.questionWeight.toFixed(2)}</Typography>
              </TableCell>
              <TableCell align="right">
                <Typography variant="body2">{row.rating.toFixed(0)}</Typography>
              </TableCell>
              <TableCell align="right">
                <Typography variant="body2" fontWeight={600}>
                  {row.desktop.weightedScore.toFixed(2)}
                </Typography>
              </TableCell>
              <TableCell align="right">
                <Typography variant="body2" fontWeight={600}>
                  {row.mobile.weightedScore.toFixed(2)}
                </Typography>
              </TableCell>
              <TableCell align="right">
                <Typography variant="body2">{row.maxWeightedScore.toFixed(2)}</Typography>
              </TableCell>
            </TableRow>
          ))}
          <TableRow>
            <TableCell colSpan={6} align="right">
              <Typography variant="subtitle2">Total</Typography>
            </TableCell>
            <TableCell align="right">
              <Typography variant="subtitle1" fontWeight={700}>
                {totals.desktop.toFixed(2)}
              </Typography>
            </TableCell>
            <TableCell align="right">
              <Typography variant="subtitle1" fontWeight={700}>
                {totals.mobile.toFixed(2)}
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






