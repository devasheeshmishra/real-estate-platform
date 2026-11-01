const API_BASE_URL = 'http://localhost:5000/api';

export async function getLeads({ 
    search = '', 
    status = '',
    page = 1,
    limit = 2,
} = {}) {
    const params = new URLSearchParams();

    if (search) {
        params.append('search', search);
    }

    if (status && status !== 'All') { 
        params.append('status', status); 
    }

    params.append('page', String(page));
    params.append('limit', String(limit));

    const response = await fetch(
        `${API_BASE_URL}/leads?${params.toString()}`
    );

    const result = await response.json().catch(() => ({}));
    
    if(!response.ok) {
        throw new Error(
            result.message || result.error || 'Failed to fetch leads'
        );
    }

    return result;
}

// ========================================
// GET GLOBAL LEAD STATISTICS
// ========================================
export async function getLeadStatistics() {
    const response = await fetch(`${API_BASE_URL}/leads/statistics`);
    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(
            result.message || result.error || 'Failed to fetch lead statistics'
        );
    }

    return result;
}

export async function createLead(lead) {
    const response = await fetch(`${API_BASE_URL}/leads`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(lead),
    });

    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(
            result.message ||
            result.error ||
            `Failed to create lead (${response.status})`,            
        );
    }
    return result;
}

export async function updateLead(id, lead) {
    const response = await fetch(`${API_BASE_URL}/leads/${id}`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(lead),
    });

    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(
            result.message ||
            result.error ||
            `Failed to update lead (${response.status})`,
        );
    }

    return result;
}

export async function getLeadById(id) {
    const response = await fetch(`${API_BASE_URL}/leads/${id}`);

    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(
            result.message ||
            result.error ||
            `Failed to fetch lead (${response.status})`,
        );
    }
    return result;
}