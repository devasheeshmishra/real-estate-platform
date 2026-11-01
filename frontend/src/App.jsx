import { Outlet } from 'react-router-dom';

function App() {
  return (
    <div className='app'>
      <header>
        <h2>Real Estate CRM</h2>
      </header>

      <Outlet />
    </div>
  );
}

export default App;