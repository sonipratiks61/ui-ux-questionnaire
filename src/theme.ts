import { createTheme } from '@mui/material/styles';

export const theme = createTheme({
  palette: {
    primary: {
      main: '#673ab7'
    },
    secondary: {
      main: '#ff7043'
    },
    background: {
      default: '#f4f3fb'
    }
  },
  shape: {
    borderRadius: 6
  },
  typography: {
    fontFamily: 'Roboto, "Helvetica Neue", Arial, sans-serif'
  }
});

