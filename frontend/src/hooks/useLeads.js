import { useEffect, useState } from 'react';
import { getLeads } from '../services/api';

function useLeads({ filters, pagination, refreshKey, setPagination }) {
    // 1. Store leads received from backend
    const [leads, setLeads] = useState([]);

    // 2. Track API loading state
    const [loading, setLoading] = useState(true);

    // 3. Store API errors
    const [error, setError] = useState('');

    // 4. Fetch leads whenever dependencies change
    useEffect(() => {
        let isActive = true;

        async function loadLeads() {
            setLoading(true);
            setError('');

            try {
                const result = await getLeads({
                    ...filters,
                    page: pagination.page,
                    limit: pagination.limit,
                });

                if (isActive) {
                    setLeads(
                        Array.isArray(result.data) ? result.data : []
                    );

                    setPagination((current) => ({
                        ...current,
                        ...result.pagination,
                    }));
                }
            } catch (err) {
                if (isActive) {
                    setError(err.message || 'Unable to load leads.');
                    setLeads([]);
                }
            } finally {
                if (isActive) {
                    setLoading(false);
                }
            }
        }

        loadLeads();

        return () => {
            isActive = false;
        };
    },[
        filters,
        pagination.page,
        pagination.limit,
        refreshKey,
        setPagination,
    ]);

    // 5. Expose data and state to component
    return {
        leads,
        setLeads,
        loading,
        error,
    };
}

export default useLeads;