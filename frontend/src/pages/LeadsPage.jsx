
import { useEffect, useState } from 'react';
import useLeads from '../hooks/useLeads';
import {
    createLead,
    updateLead,
    getLeadById,
    getLeadStatistics,
    deleteLead,
} from '../services/api';

const initialForm = {
    name: '',
    phone: '',
    status: 'New',
};

function formatCreatedAt(value) {
    if (!value) return '—';

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return '—';

    return new Intl.DateTimeFormat('en-IN', {
        timeZone: 'Asia/Kolkata',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
    }).format(date);
}

function LeadsPage() {
    const [statistics, setStatistics] = useState({
        totalLeads: 0,
        statusCounts: {
            New: 0,
            "Follow-up": 0,
            Converted: 0,
            Lost: 0
        }
    });
    const [statisticsLoading, setStatisticsLoading] = useState(true);
    const [statisticsError, setStatisticsError] = useState('');

    const [searchInput, setSearchInput] = useState('');
    const [statusInput, setStatusInput] = useState('All');
    const [filters, setFilters] = useState({
        search: '',
        status: 'All',
    });

    const [formData, setFormData] = useState(initialForm);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [formError, setFormError] = useState('');
    const [success, setSuccess] = useState('');

    const [editingLead, setEditingLead] = useState(null);
    const [editForm, setEditForm] = useState({
        name: '',
        phone: '',
        status: 'New',
    });
    const [editError, setEditError] = useState('');
    const [editSuccess, setEditSuccess] = useState('');
    const [isUpdating, setIsUpdating] = useState(false);

    const [deletingLeadId, setDeletingLeadId] = useState(null);
    const [deleteError, setDeleteError] = useState('');
    const [deleteSuccess, setDeleteSuccess] = useState('');

    const [refreshKey, setRefreshKey] = useState(0);

    const [pagination, setPagination] = useState({
        page: 1,
        limit: 5,
        totalRecords: 0,
        totalPages: 0,
    });

    const {
        leads,
        loading,
        error,
    } = useLeads({
        filters,
        pagination,
        refreshKey,
        setPagination
    })

    const [viewingLead, setViewingLead] = useState(null);
    const [detailsLoading, setDetailsLoading] = useState(false);
    const [detailsError, setDetailsError] = useState('');

    // AUTO-CLEAR SUCCESS MESSAGES
    useEffect(() => {
        if (!success && !editSuccess && !deleteSuccess) {
            return;
        }

        const timerId = setTimeout(() => {
            setSuccess('');
            setEditSuccess('');
            setDeleteSuccess('');
        }, 3000);

        return () => {
            clearTimeout(timerId);
        };
    }, [success, editSuccess, deleteSuccess]);


    // ========================================
    // LOAD GLOBAL LEAD STATISTICS
    // ========================================
    useEffect(() => {
        let isActive = true;

        async function loadStatistics() {
            setStatisticsLoading(true);
            setStatisticsError('');

            try {
                const result = await getLeadStatistics();

                if (isActive) {
                    setStatistics(result);
                }
            } catch (error) {
                if (isActive) {
                    setStatisticsError(
                        error.message || 'Unable to load lead statistics.'
                    );
                }
            } finally {
                if (isActive) {
                    setStatisticsLoading(false);
                }
            }
        }
        loadStatistics();
        return () => {
            isActive = false;
        };
    }, [refreshKey]);

    function handleFilterSubmit(event) {
        event.preventDefault();

        setPagination((current) => ({
            ...current,
            page: 1,
        }));

        setFilters({
            search: searchInput,
            status: statusInput,
        });
    }

    function handleResetFilters() {
        setSearchInput('');
        setStatusInput('All');

        setPagination((current) => ({
            ...current,
            page: 1,
        }));

        setFilters({
            search: '',
            status: 'All',
        });
    }

    function handleFormChange(event) {
        const { name, value } = event.target;

        setFormData((current) => ({
            ...current,
            [name]: value,
        }));

        setFormError('');
        setSuccess('');
    }

    async function handleCreateLead(event) {
        event.preventDefault();
        setFormError('');
        setSuccess('');

        const cleanName = formData.name.trim();
        const cleanPhone = formData.phone.trim();

        if (!cleanName) {
            setFormError('Please enter the lead name.');
            return;
        }

        if (!/^\d{10}$/.test(cleanPhone)) {
            setFormError('Enter a valid 10-digit phone number.');
            return;
        }

        setIsSubmitting(true);

        try {
            await createLead({
                name: cleanName,
                phone: cleanPhone,
                status: formData.status,
            });

            setFormData(initialForm);
            setSuccess('Lead created successfully.');
            setRefreshKey((previous) => previous + 1);

            // Clear filters so the new lead is visible.
            setSearchInput('');
            setStatusInput('All');
            setFilters({ search: '', status: 'All' });

            setPagination((current) => ({
                ...current,
                page: 1,
            }));

        } catch (err) {
            setFormError(err.message || 'Unable to create lead.');
        } finally {
            setIsSubmitting(false);
        }
    }

    // const countByStatus = (status) =>
    //     leads.filter((lead) => lead.status === status).length;

    function handleEditClick(lead) {
        setEditingLead(lead);
        setEditForm({
            name: lead.name,
            phone: lead.phone,
            status: lead.status,
        });
        setEditError('');
        setEditSuccess('');
    }

    function handleEditChange(event) {
        const { name, value } = event.target;

        setEditForm((previous) => ({
            ...previous,
            [name]: value,
        }));
    }

    async function handleEditSubmit(event) {
        event.preventDefault();

        if (!editForm.name.trim()) {
            setEditError('Name is required.');
            return;
        }

        if (!/^\d{10}$/.test(editForm.phone.trim())) {
            setEditError('Phone number must contain exactly 10 digits.');
            return;
        }

        setIsUpdating(true);
        setEditError('');
        setEditSuccess('');

        try {
            await updateLead(editingLead.id, {
                name: editForm.name.trim(),
                phone: editForm.phone.trim(),
                status: editForm.status,
            });

            setEditSuccess('Lead updated successfully.');
            setEditingLead(null);
            setRefreshKey((previous) => previous + 1);
            // await loadLeads();
        } catch (error) {
            setEditError(error.message || 'Unable to update lead.');
        } finally {
            setIsUpdating(false);
        }
    }

    async function handleDeleteLead(lead) {
        const isConfirmed = window.confirm(
            `Are you sure you want to delete "${lead.name}"?`
        );

        if (!isConfirmed) {
            return;
        }

        setDeletingLeadId(lead.id);
        setDeleteError('');
        setDeleteSuccess('');

        try {
            await deleteLead(lead.id);

            if (leads.length === 1 && pagination.page > 1) {
                setPagination((current) => ({
                    ...current,
                    page: current.page - 1,
                }));
            }

            setDeleteSuccess(
                `Lead "${lead.name}" deleted successfully.`
            );

            setRefreshKey((previous) => previous + 1);
        } catch (error) {
            setDeleteError(
                error.message || 'Unable to delete lead.'
            );
        } finally {
            setDeletingLeadId(null);
        }
    }

    async function handleViewDetails(lead) {
        setViewingLead(null);
        setDetailsError('');
        setDetailsLoading(true);

        try {
            const result = await getLeadById(lead.id);
            setViewingLead(result);
        } catch (error) {
            setDetailsError(error.message || 'Unable to load lead details.');
        } finally {
            setDetailsLoading(false);
        }
    }

    return (
        <main className="dashboard">
            <section className="page-heading">
                <div>
                    <p className="eyebrow">REAL ESTATE CRM</p>
                    <h1>Lead Management</h1>
                    <p className="muted">
                        Manage your property enquiries in one place.
                    </p>
                </div>
                <span className="live-indicator">Lead workspace</span>
            </section>

            <section className="stats-grid" aria-label="Lead summary">
                {/* Total leads */}
                <article className="stat-card">
                    <span className="stat-label">Total Leads</span>
                    <strong>
                        {statisticsLoading ? '...' : statistics.totalLeads}
                    </strong>
                    <span className="stat-note">All database records</span>
                </article>

                {/* New Leads */}
                <article className="stat-card status-new">
                    <span className="stat-label">New</span>
                    <strong>
                        {statisticsLoading ? '...' : statistics.statusCounts.New}
                    </strong>
                    <span className="stat-note">Awaiting follow-up</span>
                </article>

                {/* Follow-up Leads */}
                <article className="stat-card status-follow-up">
                    <span className="stat-label">Follow-up</span>
                    <strong>
                        {statisticsLoading ? '...' : statistics.statusCounts['Follow-up']}
                    </strong>
                    <span className="stat-note">In progress</span>
                </article>

                {/* Converted Leads */}
                <article className="stat-card status-converted">
                    <span className="stat-label">Converted</span>
                    <strong>
                        {statisticsLoading ? '...' : statistics.statusCounts.Converted}
                    </strong>
                    <span className="stat-note">Successful leads</span>
                </article>

                {/* Lost Leads */}
                <article className="stat-card status-lost">
                    <span className="stat-label">Lost</span>
                    <strong>
                        {statisticsLoading ? '...' : statistics.statusCounts.Lost}
                    </strong>
                    <span className="stat-note">Unsuccessful leads</span>
                </article>
            </section>

            {statisticsError && (
                <p className="message message-error" role="alert">
                    Statistics: {statisticsError}
                </p>
            )}

            <section className="panel">
                <div className="section-heading">
                    <div>
                        <h2>Add a new lead</h2>
                        <p className="muted">Enter the details of a new enquiry.</p>
                    </div>
                </div>

                <form className="lead-form" onSubmit={handleCreateLead}>
                    <div className="form-field">
                        <label htmlFor="lead-name">Full name</label>
                        <input
                            id="lead-name"
                            name="name"
                            type="text"
                            placeholder="e.g. Rahul Sharma"
                            value={formData.name}
                            onChange={handleFormChange}
                            maxLength={100}
                            required
                        />
                    </div>

                    <div className="form-field">
                        <label htmlFor="lead-phone">Phone number</label>
                        <input
                            id="lead-phone"
                            name="phone"
                            type="tel"
                            inputMode="numeric"
                            placeholder="10-digit mobile number"
                            value={formData.phone}
                            onChange={handleFormChange}
                            pattern="[0-9]{10}"
                            maxLength={10}
                            required
                        />
                    </div>

                    <div className="form-field">
                        <label htmlFor="new-lead-status">Initial status</label>
                        <select
                            id="new-lead-status"
                            name="status"
                            value={formData.status}
                            onChange={handleFormChange}
                        >
                            <option value="New">New</option>
                            <option value="Follow-up">Follow-up</option>
                            <option value="Converted">Converted</option>
                            <option value="Lost">Lost</option>
                        </select>
                    </div>

                    <div className="form-actions">
                        <button
                            className="button button-primary"
                            type="submit"
                            disabled={isSubmitting}
                        >
                            {isSubmitting ? 'Saving...' : '+ Add Lead'}
                        </button>
                    </div>
                </form>

                {formError && (
                    <p className="message message-error" role="alert">
                        {formError}
                    </p>
                )}

                {success && (
                    <p className="message message-success" role="status">
                        {success}
                    </p>
                )}
            </section>

            <section className="panel">
                <div className="section-heading">
                    <div>
                        <h2>All leads</h2>
                        <p className="muted">
                            Search your records or filter by lead status.
                        </p>
                    </div>
                    <span className="result-count">
                        {pagination.totalRecords} results
                    </span>
                </div>

                <form className="filter-form" onSubmit={handleFilterSubmit}>
                    <div className="form-field search-field">
                        <label htmlFor="lead-search">Search leads</label>
                        <input
                            id="lead-search"
                            type="search"
                            placeholder="Search name or phone..."
                            value={searchInput}
                            onChange={(event) => setSearchInput(event.target.value)}
                        />
                    </div>

                    <div className="form-field status-field">
                        <label htmlFor="filter-status">Status</label>
                        <select
                            id="filter-status"
                            value={statusInput}
                            onChange={(event) => setStatusInput(event.target.value)}
                        >
                            <option value="All">All statuses</option>
                            <option value="New">New</option>
                            <option value="Follow-up">Follow-up</option>
                            <option value="Converted">Converted</option>
                            <option value="Lost">Lost</option>
                        </select>
                    </div>

                    <button className="button button-primary" type="submit">
                        Apply filters
                    </button>

                    <button
                        className="button button-secondary"
                        type="button"
                        onClick={handleResetFilters}
                    >
                        Reset
                    </button>
                </form>

                {loading ? (
                    <p className="table-message">Loading leads...</p>
                ) : error ? (
                    <p className="message message-error" role="alert">
                        {error}
                    </p>
                ) : leads.length === 0 ? (
                    <p className="table-message">
                        No leads found. Try changing your filters or add a new lead.
                    </p>
                ) : (
                    <div className="table-wrapper">
                        <table className="leads-table">
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Name</th>
                                    <th>Phone</th>
                                    <th>Status</th>
                                    <th>Created Date &amp; Time</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {leads.map((lead) => (
                                    <tr key={lead.id}>
                                        <td className="id-cell">#{lead.id}</td>
                                        <td className="name-cell">{lead.name}</td>
                                        <td>{lead.phone}</td>
                                        <td>
                                            <span
                                                className={`status-badge status-${lead.status
                                                    .toLowerCase()
                                                    .replace(/[^a-z]+/g, '-')}`}
                                            >
                                                {lead.status}
                                            </span>
                                        </td>
                                        <td className='created-at-cell'>
                                            {formatCreatedAt(lead.created_at)}
                                        </td>
                                        <td className="actions-cell">
                                            <button
                                                className="button button-secondary button-small"
                                                type="button"
                                                onClick={() => handleViewDetails(lead)}
                                            >
                                                View Details
                                            </button>
                                            <button
                                                className="button button-primary button-small"
                                                type="button"
                                                onClick={() => handleEditClick(lead)}
                                            >
                                                Edit
                                            </button>
                                            <button
                                                className="button button-delete button-small"
                                                type='button'
                                                onClick={() => handleDeleteLead(lead)}
                                                disabled={deletingLeadId === lead.id}
                                            >
                                                {deletingLeadId === lead.id ? 'Deleting...': 'Delete'}
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>

            {deleteError && (
                <p className="message message-error" role='alert'>
                    {deleteError}
                </p>
            )}
            {deleteSuccess && (
                <p className="message message-success" role='status'>
                    {deleteSuccess}
                </p>
            )}

            {detailsLoading && (
                <div className="details-overlay">
                    <section className="details-panel" role="status">
                        Loading lead details...
                    </section>
                </div>
            )}

            {!loading && !error && pagination.totalRecords > 0 && (
                <div className="pagination-container">
                    <div className="pagination-info">
                        <span>
                            Showing{' '}
                            {(pagination.page - 1) * pagination.limit + 1}
                            {' '}to{' '}
                            {Math.min(
                                pagination.page * pagination.limit,
                                pagination.totalRecords
                            )}
                            {' '}of {pagination.totalRecords} leads
                        </span>

                        <label htmlFor="page-size">
                            Row per page:
                        </label>

                        <select
                            id='page-size'
                            value={pagination.limit}
                            onChange={(event) => {
                                const selectedLimit = Number(event.target.value);
                                if (
                                    !Number.isInteger(selectedLimit) ||
                                    selectedLimit < 1 ||
                                    selectedLimit > 100
                                ) {
                                    return;
                                }
                                setPagination((previous) => ({
                                    ...previous,
                                    page: 1,
                                    limit: selectedLimit
                                }));
                            }}
                        >
                            <option value={2}>2</option>
                            <option value={5}>5</option>
                            <option value={10}>10</option>
                            <option value={20}>20</option>
                            <option value={50}>50</option>
                        </select>
                    </div>

                    <div className="pagination-actions">
                        <button
                            type='button'
                            className="button button-secondary button-small"
                            disabled={pagination.page <= 1}
                            onClick={() => {
                                setPagination((current) => ({
                                    ...current,
                                    page: current.page - 1,
                                }));
                            }}
                        >
                            Previous
                        </button>

                        <span className="page-indicator">
                            Page {pagination.page} of {pagination.totalPages}
                        </span>

                        <button
                            type='button'
                            className='button button-secondary button-small'
                            disabled={pagination.page >= pagination.totalPages}
                            onClick={() => {
                                setPagination((current) => ({
                                    ...current,
                                    page: current.page + 1,
                                }));
                            }}
                        >
                            Next
                        </button>
                    </div>
                </div>
            )}

            {detailsError && (
                <div className="message message-error" role="alert">
                    {detailsError}
                    <button
                        type="button"
                        className="button button-secondary button-small"
                        onClick={() => setDetailsError('')}
                    >
                        Dismiss
                    </button>
                </div>
            )}

            {viewingLead && (
                <div className="details-overlay">
                    <section
                        className="details-panel"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="details-title"
                    >
                        <div className="modal-heading">
                            <div>
                                <p className="eyebrow">LEAD PROFILE</p>
                                <h2 id="details-title">{viewingLead.name}</h2>
                                <p className="muted">Lead #{viewingLead.id}</p>
                            </div>

                            <button
                                type="button"
                                className="button button-secondary"
                                onClick={() => setViewingLead(null)}
                            >
                                Close
                            </button>
                        </div>

                        <div className="details-summary">
                            <div>
                                <span className="stat-label">Phone number</span>
                                <strong>{viewingLead.phone}</strong>
                            </div>

                            <div>
                                <span className="stat-label">Current status</span>
                                <strong>{viewingLead.status}</strong>
                            </div>

                            <div>
                                <span className="stat-label">Created</span>
                                <strong>{formatCreatedAt(viewingLead.created_at)}</strong>
                            </div>
                        </div>

                        <div className="history-heading">
                            <div>
                                <h3>Status history</h3>
                                <p className="muted">
                                    Track how this lead's status has changed over time.
                                </p>
                            </div>
                        </div>

                        {Array.isArray(viewingLead.lead_audit_logs) &&
                            viewingLead.lead_audit_logs.length > 0 ? (
                            <ol className="history-timeline">
                                {viewingLead.lead_audit_logs.map((log) => (
                                    <li key={log.id} className="history-item">
                                        <span className="history-dot" />

                                        <div className="history-content">
                                            <strong>
                                                {log.old_status} → {log.new_status}
                                            </strong>

                                            <span className="history-action">
                                                {log.action.replaceAll('_', ' ')}
                                            </span>

                                            <time dateTime={log.created_at}>
                                                {formatCreatedAt(log.created_at)}
                                            </time>
                                        </div>
                                    </li>
                                ))}
                            </ol>
                        ) : (
                            <p className="table-message">
                                No status changes have been recorded for this lead yet.
                            </p>
                        )}
                    </section>
                </div>
            )}

            {editSuccess && (
                <p className="message message-success" role="status">
                    {editSuccess}
                </p>
            )}

            {editingLead && (
                <div className="details-overlay">
                    <section
                        className="edit-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="edit-title"
                    >
                        <div className="modal-heading">
                            <div>
                                <p className="eyebrow">UPDATE RECORD</p>
                                <h2 id="edit-title">Edit Lead #{editingLead.id}</h2>
                                <p className="muted">
                                    Update contact details or change the lead's status.
                                </p>
                            </div>
                        </div>

                        <form className="edit-form" onSubmit={handleEditSubmit}>
                            <div className="form-field">
                                <label htmlFor="edit-name">Full name</label>
                                <input
                                    id="edit-name"
                                    name="name"
                                    value={editForm.name}
                                    onChange={handleEditChange}
                                    maxLength={100}
                                    required
                                />
                            </div>

                            <div className="form-field">
                                <label htmlFor="edit-phone">Phone number</label>
                                <input
                                    id="edit-phone"
                                    name="phone"
                                    type="tel"
                                    inputMode="numeric"
                                    value={editForm.phone}
                                    onChange={handleEditChange}
                                    pattern="[0-9]{10}"
                                    maxLength={10}
                                    required
                                />
                            </div>

                            <div className="form-field">
                                <label htmlFor="edit-status">Lead status</label>
                                <select
                                    id="edit-status"
                                    name="status"
                                    value={editForm.status}
                                    onChange={handleEditChange}
                                >
                                    <option value="New">New</option>
                                    <option value="Follow-up">Follow-up</option>
                                    <option value="Converted">Converted</option>
                                    <option value="Lost">Lost</option>
                                </select>
                            </div>

                            {editError && (
                                <p className="message message-error" role="alert">
                                    {editError}
                                </p>
                            )}

                            <div className="form-actions">
                                <button
                                    className="button button-secondary"
                                    type="button"
                                    onClick={() => {
                                        setEditingLead(null);
                                        setEditError('');
                                    }}
                                    disabled={isUpdating}
                                >
                                    Cancel
                                </button>

                                <button
                                    className="button button-primary"
                                    type="submit"
                                    disabled={isUpdating}
                                >
                                    {isUpdating ? 'Saving...' : 'Save Changes'}
                                </button>
                            </div>
                        </form>
                    </section>
                </div>
            )}
        </main>
    );
}

export default LeadsPage;
