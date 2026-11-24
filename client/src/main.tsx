import ReactDOM from 'react-dom/client';
import {App} from './App';

// No StrictMode: its double mount would send the opening "Start" twice.
ReactDOM.createRoot(document.getElementById('root')!).render(<App />);
