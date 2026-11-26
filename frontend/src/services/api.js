
const API_BASE_URL =
    import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

// ========================================
// COMMON RESPONSE HANDLER
// ========================================
async function handleResponse(response, fallbackMessage) {
    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(
            result.message ||
            result.error ||
            `${fallbackMessage} (${response.status})`
        );
    }

    return result;
}

// ========================================
// GET ALL LEADS
// ========================================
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

    return handleResponse(response, 'Failed to fetch leads');
}

// ========================================
// GET GLOBAL LEAD STATISTICS
// ========================================
export async function getLeadStatistics() {
    const response = await fetch(
        `${API_BASE_URL}/leads/statistics`
    );

    return handleResponse(
        response,
        'Failed to fetch lead statistics'
    );
}

// ========================================
// CREATE LEAD
// ========================================
export async function createLead(lead) {
    const response = await fetch(`${API_BASE_URL}/leads`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(lead),
    });

    return handleResponse(response, 'Failed to create lead');
}

// ========================================
// UPDATE LEAD
// ========================================
export async function updateLead(id, lead) {
    const response = await fetch(`${API_BASE_URL}/leads/${id}`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(lead),
    });

    return handleResponse(response, 'Failed to update lead');
}

// ========================================
// GET LEAD BY ID
// ========================================
export async function getLeadById(id) {
    const response = await fetch(`${API_BASE_URL}/leads/${id}`);

    return handleResponse(response, 'Failed to fetch lead');
}

// ========================================
// DELETE LEAD
// ========================================
export async function deleteLead(id) {
    const response = await fetch(`${API_BASE_URL}/leads/${id}`, {
        method: 'DELETE',
    });

    return handleResponse(response, 'Failed to delete lead');
}
