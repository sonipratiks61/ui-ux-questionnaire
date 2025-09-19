import React from 'react';
import ReactDOM from 'react-dom/client';
import { CssBaseline, StyledEngineProvider } from '@mui/material';
import { ThemeProvider } from '@mui/material/styles';
import QuestionnaireApp from './QuestionnaireApp';
import { theme } from './theme';

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <StyledEngineProvider injectFirst>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <QuestionnaireApp />
      </ThemeProvider>
    </StyledEngineProvider>
  </React.StrictMode>
);
