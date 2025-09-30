import { useMemo, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import FormControl from "@mui/material/FormControl";
import FormHelperText from "@mui/material/FormHelperText";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import Select, { SelectChangeEvent } from "@mui/material/Select";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import TextField from "@mui/material/TextField";
import questionsData from "./data/questions.json";
import domainsData from "./data/domains.json";
import type { Domain, Question } from "./types";
import { buildDomainLookups } from "./utils/questionnaire";

const questions = questionsData as Question[];
const domains = domainsData as Domain[];

const App = () => {
  const [selectedDomainId, setSelectedDomainId] = useState("");
  const [error, setError] = useState("");
  const [siteUrl, setSiteUrl] = useState("");
  const { counts } = useMemo(() => buildDomainLookups(questions, domains), []);
  const activeDomain = useMemo<Domain | undefined>(
    () => domains.find((domain) => domain.id === selectedDomainId),
    [selectedDomainId]
  );

  const handleDomainChange = (event: SelectChangeEvent<string>) => {
    setSelectedDomainId(event.target.value as string);
    setError("");
  };

  const handleOpenQuestionnaire = () => {
    if (!selectedDomainId) {
      setError("Select a domain to continue.");
      return;
    }

    const baseUrl =
      typeof chrome !== "undefined" && chrome.runtime?.getURL
        ? chrome.runtime.getURL("questionnaire.html")
        : new URL("questionnaire.html", window.location.origin).toString();

    const url = new URL(baseUrl);
    url.searchParams.set("domain", selectedDomainId);
    if (siteUrl) {
      url.searchParams.set("site", siteUrl);
    }

    window.open(url.toString(), "_blank", "noopener,noreferrer");
  };

  return (
    <Box sx={{ width: 360 }}>
      <Paper
        elevation={0}
        square
        sx={{
          borderRadius: 0,
          minHeight: "100vh",
          bgcolor: "#f7f5ff",
        }}
      >
        <Box
          sx={{
            px: 2.5,
            py: 2,
            bgcolor: "primary.main",
            color: "primary.contrastText",
            backgroundImage:
              "linear-gradient(135deg, #673ab7 0%, #512da8 100%)",
          }}
        >
          <Typography variant="h6" fontWeight={600}>
            Experience audit
          </Typography>
          <Typography variant="body2" color="rgba(255,255,255,0.85)">
            Choose your focus area and open the questionnaire in a new tab.
          </Typography>
        </Box>

        <Box sx={{ px: 2.5, py: 2.25 }}>
          <Stack spacing={2.25}>
            <Stack spacing={1}>
              <Typography variant="subtitle1" fontWeight={600}>
                UI/UX Questionnaire
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Select a domain to open an assessment page with weighted
                scoring.
              </Typography>
            </Stack>
            <TextField
              size="small"
              label="Site URL (optional)"
              value={siteUrl}
              onChange={(e) => setSiteUrl(e.target.value)}
              placeholder="https://example.com"
              fullWidth
            />

            <FormControl fullWidth size="small">
              <InputLabel id="domain-select-label">Domain</InputLabel>
              <Select
                labelId="domain-select-label"
                value={selectedDomainId}
                label="Domain"
                onChange={handleDomainChange}
              >
                {domains.map((domain) => (
                  <MenuItem key={domain.id} value={domain.id}>
                    <Stack
                      direction="row"
                      spacing={1}
                      alignItems="center"
                      sx={{ width: "100%" }}
                    >
                      <Typography variant="body2" sx={{ flexGrow: 1 }}>
                        {domain.name}
                      </Typography>
                      <Chip
                        size="small"
                        label={`${counts[domain.id] ?? 0} Qs`}
                        variant="outlined"
                        color="default"
                      />
                    </Stack>
                  </MenuItem>
                ))}
              </Select>
              <FormHelperText>
                Choose the focus area before launching the questionnaire.
              </FormHelperText>
            </FormControl>

            {activeDomain ? (
              <Paper
                variant="outlined"
                sx={{ p: 1.5, backgroundColor: "primary.50", borderRadius: 2 }}
              >
                <Stack spacing={0.5}>
                  <Typography variant="subtitle2" color="primary.dark">
                    {activeDomain.name}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {activeDomain.description}
                  </Typography>
                </Stack>
              </Paper>
            ) : (
              <Paper
                variant="outlined"
                sx={{
                  p: 1.5,
                  color: "text.secondary",
                  backgroundColor: "grey.50",
                  borderRadius: 2,
                }}
              >
                <Typography variant="body2">
                  Pick a domain to explore its curated checklist.
                </Typography>
              </Paper>
            )}

            {error && <Alert severity="warning">{error}</Alert>}

            <Button
              size="large"
              variant="contained"
              onClick={handleOpenQuestionnaire}
            >
              Open questionnaire
            </Button>
          </Stack>
        </Box>
      </Paper>
    </Box>
  );
};

export default App;
