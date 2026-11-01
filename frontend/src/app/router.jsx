import { createBrowserRouter } from 'react-router-dom';
import App from '../App';
import LeadsPage from '../pages/LeadsPage';

const router = createBrowserRouter([
    {
        path: '/',
        element: <App />,
        children: [
            {
                index: true,
                element: <LeadsPage />,
            },
        ],
    },
]);

export default router;
 