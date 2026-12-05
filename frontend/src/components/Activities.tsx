
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { menuItems } from "../constants/navigation";

import {
  Activity as ActivityIcon,
  ArrowUpRight,
  Trash2,
  RefreshCw,
  Settings,
  Sparkles,
  MoreHorizontal,
  X,
  Menu,
  Search,
  Bell,
  LogOut,
  Pencil,
  Plus,
  ChevronLeft,
  ChevronRight,
  Calendar,
  Phone,
  Mail,
  FileText,
  Video,
} from "lucide-react";

import {
  getActivities,
  createActivity,
  updateActivity,
  deleteActivity,
  getLeads,
  getCustomers,
  getContacts,
  getTasks,
  type Activity,
  type ActivityInput,
  type Lead,
  type Customer,
  type Contact,
  type Task,
} from "../lib/api";

type RelationType = "lead" | "customer" | "contact" | "task";

interface ActivityForm {
  type: Activity["type"];
  subject: string;
  description: string;
  activity_at: string;
  relation_type: RelationType;
  relation_id: number | "";
}

function getLocalDateTime(value?: string) {
  const date = value ? new Date(value) : new Date();

  const offset = date.getTimezoneOffset();
  const localDate = new Date(date.getTime() - offset * 60000);

  return localDate.toISOString().slice(0, 16);
}

function getActivityIcon(type: Activity["type"]) {
  switch (type) {
    case "call":
      return <Phone size={16} />;
    case "email":
      return <Mail size={16} />;
    case "meeting":
      return <Video size={16} />;
    case "follow_up":
      return <Calendar size={16} />;
    default:
      return <FileText size={16} />;
  }
}

function getRelatedName(activity: Activity) {
  if (activity.lead) {
    return `Lead: ${activity.lead.first_name} ${activity.lead.last_name || ""}`;
  }

  if (activity.customer) {
    return `Customer: ${activity.customer.first_name} ${activity.customer.last_name || ""}`;
  }

  if (activity.contact) {
    return `Contact: ${activity.contact.first_name} ${activity.contact.last_name || ""}`;
  }

  if (activity.task) {
    return `Task: ${activity.task.title}`;
  }

  return "No related record";
}

function Activities() {
  const navigate = useNavigate();
  const location = useLocation();

  const [menuOpen, setMenuOpen] = useState(false);

  const [activities, setActivities] = useState<Activity[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const [currentPage, setCurrentPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);

  const [showModal, setShowModal] = useState(false);
  const [editingActivity, setEditingActivity] =
    useState<Activity | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState<ActivityForm>({
    type: "note",
    subject: "",
    description: "",
    activity_at: getLocalDateTime(),
    relation_type: "lead",
    relation_id: "",
  });

  const [currentUser] = useState<{ name?: string } | null>(() => {
    try {
      const stored = sessionStorage.getItem("auth_user");
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  const handleLogout = () => {
    sessionStorage.removeItem("auth_token");
    sessionStorage.removeItem("auth_user");
    navigate("/login", { replace: true });
  };

  const loadInitialData = async () => {
    const token = sessionStorage.getItem("auth_token");

    if (!token) {
      navigate("/login");
      return;
    }

    try {
      const [
        leadsResponse,
        customersResponse,
        contactsResponse,
        tasksResponse,
      ] = await Promise.all([
        getLeads(token, { page: 1 }),
        getCustomers(token, { page: 1 }),
        getContacts(token, { page: 1 }),
        getTasks(token),
      ]);

      setLeads(leadsResponse.data.data);
      setCustomers(customersResponse.data.data);
      setContacts(contactsResponse.data.data);
      setTasks(tasksResponse.data.data);
    } catch (err) {
      console.error("Related records loading failed:", err);
    }
  };

  const loadActivities = async (
    page = currentPage,
    searchValue = search,
    typeValue = typeFilter,
    fromValue = fromDate,
    toValue = toDate
  ) => {
    try {
      setLoading(true);
      setError("");

      const token = sessionStorage.getItem("auth_token");

      if (!token) {
        navigate("/login");
        return;
      }

      const response = await getActivities(token, {
        page,
        search: searchValue || undefined,
        type: typeValue || undefined,
        from_date: fromValue || undefined,
        to_date: toValue || undefined,
      });

      setActivities(response.data.data);
      setCurrentPage(response.data.current_page);
      setLastPage(response.data.last_page);
      setTotal(response.data.total);
    } catch (err) {
      console.error("Activities loading failed:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load activities."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadActivities(1, "", "", "", "");
    loadInitialData();
  }, []);

  const handleSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setSearch(searchInput);
    setCurrentPage(1);

    loadActivities(1, searchInput, typeFilter, fromDate, toDate);
  };

  const resetForm = () => {
    setForm({
      type: "note",
      subject: "",
      description: "",
      activity_at: getLocalDateTime(),
      relation_type: "lead",
      relation_id: "",
    });

    setEditingActivity(null);
  };

  const openCreateModal = () => {
    resetForm();
    setShowModal(true);
  };

  const openEditModal = (activity: Activity) => {
    let relationType: RelationType = "lead";
    let relationId: number | "" = "";

    if (activity.lead_id) {
      relationType = "lead";
      relationId = activity.lead_id;
    } else if (activity.customer_id) {
      relationType = "customer";
      relationId = activity.customer_id;
    } else if (activity.contact_id) {
      relationType = "contact";
      relationId = activity.contact_id;
    } else if (activity.task_id) {
      relationType = "task";
      relationId = activity.task_id;
    }

    setEditingActivity(activity);

    setForm({
      type: activity.type,
      subject: activity.subject,
      description: activity.description || "",
      activity_at: getLocalDateTime(activity.activity_at),
      relation_type: relationType,
      relation_id: relationId,
    });

    setShowModal(true);
  };

  const handleFormChange = (
    event: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]:
        name === "relation_id"
          ? value
            ? Number(value)
            : ""
          : value,
    }));
  };

  const handleSaveActivity = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (!form.subject.trim()) {
      alert("Activity subject is required.");
      return;
    }

    if (!editingActivity && !form.relation_id) {
      alert("Please select a related record.");
      return;
    }

    try {
      setSaving(true);

      const token = sessionStorage.getItem("auth_token");

      if (!token) {
        navigate("/login");
        return;
      }

      const payload: ActivityInput = {
        type: form.type,
        subject: form.subject.trim(),
        description: form.description.trim() || undefined,
        activity_at: form.activity_at,
      };

      if (!editingActivity) {
        payload.lead_id = null;
        payload.customer_id = null;
        payload.contact_id = null;
        payload.task_id = null;

        if (form.relation_type === "lead") {
          payload.lead_id = Number(form.relation_id);
        } else if (form.relation_type === "customer") {
          payload.customer_id = Number(form.relation_id);
        } else if (form.relation_type === "contact") {
          payload.contact_id = Number(form.relation_id);
        } else {
          payload.task_id = Number(form.relation_id);
        }

        await createActivity(token, payload);
        alert("Activity created successfully.");
      } else {
        await updateActivity(token, editingActivity.id, payload);
        alert("Activity updated successfully.");
      }

      setShowModal(false);
      resetForm();

      await loadActivities(
        currentPage,
        search,
        typeFilter,
        fromDate,
        toDate
      );
    } catch (err) {
      console.error("Activity save failed:", err);
      alert(
        err instanceof Error
          ? err.message
          : "Unable to save activity."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Are you sure you want to delete this activity?")) {
      return;
    }

    try {
      const token = sessionStorage.getItem("auth_token");

      if (!token) {
        navigate("/login");
        return;
      }

      await deleteActivity(token, id);

      const nextPage =
        activities.length === 1 && currentPage > 1
          ? currentPage - 1
          : currentPage;

      await loadActivities(
        nextPage,
        search,
        typeFilter,
        fromDate,
        toDate
      );

      alert("Activity deleted successfully.");
    } catch (err) {
      console.error("Activity deletion failed:", err);
      alert("Unable to delete activity.");
    }
  };

  const handleFilterChange = (type: string) => {
    setTypeFilter(type);
    setCurrentPage(1);

    loadActivities(1, search, type, fromDate, toDate);
  };

  const handleDateFilter = (
    from: string,
    to: string
  ) => {
    setFromDate(from);
    setToDate(to);
    setCurrentPage(1);

    loadActivities(1, search, typeFilter, from, to);
  };

  const handlePageChange = (page: number) => {
    if (page < 1 || page > lastPage) return;

    loadActivities(
      page,
      search,
      typeFilter,
      fromDate,
      toDate
    );
  };

  // const menuItems = [
  //   { label: "Dashboard", icon: LayoutDashboard, path: "/dashboard" },
  //   { label: "Leads", icon: Users, path: "/leads" },
  //   { label: "Customers", icon: UserRound, path: "/customers" },
  //   { label: "Contacts", icon: Users, path: "/contacts" },
  //   { label: "Tasks", icon: CheckSquare, path: "/tasks" },
  //   { label: "Activities", icon: ActivityIcon, path: "/activities" },
  //   { label: "Reports", icon: BarChart3, path: "/reports" },
  // ];

  const relationOptions =
    form.relation_type === "lead"
      ? leads.map((item) => ({
          id: item.id,
          label: `${item.first_name} ${item.last_name || ""}${item.company ? ` - ${item.company}` : ""}`,
        }))
      : form.relation_type === "customer"
        ? customers.map((item) => ({
            id: item.id,
            label: `${item.first_name} ${item.last_name || ""}${item.company ? ` - ${item.company}` : ""}`,
          }))
        : form.relation_type === "contact"
          ? contacts.map((item) => ({
              id: item.id,
              label: `${item.first_name} ${item.last_name || ""}`,
            }))
          : tasks.map((item) => ({
              id: item.id,
              label: item.title,
            }));

  return (
    <div className="app-layout">
      {menuOpen && (
        <div
          className="mobile-overlay"
          onClick={() => setMenuOpen(false)}
        />
      )}

      <div className={menuOpen ? "sidebar-holder open" : "sidebar-holder"}>
        <aside className="sidebar">
          <div className="sidebar-brand">
            <div className="brand-icon">
              <Sparkles size={21} />
            </div>
            <span>
              SmartCRM <small>AI</small>
            </span>
            <button
              className="close-menu"
              onClick={() => setMenuOpen(false)}
            >
              <X />
            </button>
          </div>

          <div className="workspace">
            <div className="workspace-avatar">S</div>
            <div>
              <strong>Smart Solutions</strong>
              <small>Free workspace</small>
            </div>
            <MoreHorizontal size={19} />
          </div>

          <p className="menu-heading">WORKSPACE</p>

          <nav className="side-nav">
            {menuItems.map((item) => (
              <Link
                key={item.label}
                to={item.path}
                onClick={() => setMenuOpen(false)}
                className={
                  location.pathname === item.path ? "active" : ""
                }
              >
                <item.icon size={19} />
                {item.label}
              </Link>
            ))}
          </nav>

          <p className="menu-heading settings-heading">PREFERENCES</p>

          <nav className="side-nav">
            <Link
              to="/settings"
              onClick={() => setMenuOpen(false)}
            >
              <Settings size={19} />
              Settings
            </Link>
          </nav>

          <div className="sidebar-bottom">
            <div className="upgrade-card">
              <Sparkles size={20} />
              <strong>Unlock AI features</strong>
              <p>Work smarter with AI-powered insights.</p>
              <button>
                Explore features <ArrowUpRight size={14} />
              </button>
            </div>

            <div className="profile-row">
              <div className="profile-avatar">
                {currentUser?.name?.charAt(0).toUpperCase() || "A"}
              </div>
              <div>
                <strong>{currentUser?.name || "Admin User"}</strong>
                <small>SmartCRM Account</small>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                title="Logout"
                className="logout-btn"
              >
                <LogOut size={18} />
              </button>
            </div>
          </div>
        </aside>
      </div>

      <main className="main-area">
        <header className="topbar">
          <button
            className="mobile-menu"
            onClick={() => setMenuOpen(true)}
          >
            <Menu />
          </button>

          <div className="breadcrumb">
            Workspace <span>/</span> <strong>Activities</strong>
          </div>

          <div className="topbar-actions">
            <div className="search-box">
              <Search size={17} />
              <input placeholder="Search anything..." />
            </div>

            <button className="icon-btn notification">
              <Bell size={19} />
              <i />
            </button>

            <div className="top-profile">
              <div className="profile-avatar">
                {currentUser?.name?.charAt(0).toUpperCase() || "A"}
              </div>
              <span>{currentUser?.name || "Admin User"}</span>
            </div>

            <button
              type="button"
              className="icon-btn logout-topbar"
              onClick={handleLogout}
              title="Logout"
              aria-label="Logout"
            >
              <LogOut size={19} />
            </button>
          </div>
        </header>

        <div className="dashboard-content">
          <div className="page-heading">
            <div>
              <h1>Activity Management</h1>
              <p>
                Track calls, meetings, emails, notes and follow-ups.
              </p>
            </div>

            <button
              className="submit-btn"
              onClick={openCreateModal}
            >
              <Plus size={17} />
              Add New Activity
            </button>
          </div>

          <section className="panel tasks-panel">
            <div className="panel-heading">
              <div>
                <h3>All Activities ({total})</h3>
                <p>View and manage your CRM activity history</p>
              </div>

              <button
                className="text-btn"
                onClick={() => loadActivities(currentPage)}
                disabled={loading}
              >
                <RefreshCw size={15} />
                Refresh
              </button>
            </div>

            <div className="lead-toolbar">
              <form
                className="lead-search-form"
                onSubmit={handleSearch}
              >
                <Search size={17} />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(event) =>
                    setSearchInput(event.target.value)
                  }
                  placeholder="Search activity subject or description..."
                />
                <button
                  type="submit"
                  className="submit-btn filter-search-btn"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "8px",
                    minHeight: "42px",
                    padding: "0 18px",
                    border: "none",
                    borderRadius: "8px",
                    whiteSpace: "nowrap",
                    cursor: "pointer",
                  }}
                >
                  <Search size={16} />
                  Search
                </button>
              </form>

              <select
                value={typeFilter}
                onChange={(event) =>
                  handleFilterChange(event.target.value)
                }
                aria-label="Filter by activity type"
              >
                <option value="">All Types</option>
                <option value="note">Note</option>
                <option value="call">Call</option>
                <option value="meeting">Meeting</option>
                <option value="follow_up">Follow Up</option>
                <option value="email">Email</option>
              </select>
            </div>

            <div
              className="lead-toolbar activity-date-toolbar"
              style={{
                display: "flex",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "12px",
                marginTop: "14px",
              }}
            >
              <label style={{ display: "flex", alignItems: "center", gap: "8px", color: "#64748b", fontSize: "13px", fontWeight: 600 }}>
                From
                <input
                  className="activity-date-input"
                  type="date"
                  value={fromDate}
                  onChange={(event) =>
                    handleDateFilter(event.target.value, toDate)
                  }
                  aria-label="From date"
                  style={{
                    width: "180px",
                    height: "46px",
                    padding: "0 12px",
                    border: "1px solid #dbe3ef",
                    borderRadius: "9px",
                    background: "#ffffff",
                    color: "#334155",
                    fontSize: "14px",
                    fontFamily: "inherit",
                    boxSizing: "border-box",
                    outline: "none",
                  }}
                />
              </label>

              <label style={{ display: "flex", alignItems: "center", gap: "8px", color: "#64748b", fontSize: "13px", fontWeight: 600 }}>
                To
                <input
                  className="activity-date-input"
                  type="date"
                  value={toDate}
                  onChange={(event) =>
                    handleDateFilter(fromDate, event.target.value)
                  }
                  aria-label="To date"
                  style={{
                    width: "180px",
                    height: "46px",
                    padding: "0 12px",
                    border: "1px solid #dbe3ef",
                    borderRadius: "9px",
                    background: "#ffffff",
                    color: "#334155",
                    fontSize: "14px",
                    fontFamily: "inherit",
                    boxSizing: "border-box",
                    outline: "none",
                  }}
                />
              </label>

              <button
                type="button"
                className="cancel-btn clear-filter-btn"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "8px",
                  height: "46px",
                  padding: "0 18px",
                  border: "1px solid #dbe3ef",
                  borderRadius: "9px",
                  background: "#ffffff",
                  color: "#475569",
                  fontSize: "14px",
                  fontWeight: 600,
                  whiteSpace: "nowrap",
                  cursor: "pointer",
                }}
                onClick={() => {
                  setSearch("");
                  setSearchInput("");
                  setTypeFilter("");
                  setFromDate("");
                  setToDate("");
                  setCurrentPage(1);
                  loadActivities(1, "", "", "", "");
                }}
              >
                <X size={16} />
                Clear Filters
              </button>
            </div>

            {loading ? (
              <p className="lead-message">Loading activities...</p>
            ) : error ? (
              <div className="lead-message error-message">
                {error}
                <button onClick={() => loadActivities(currentPage)}>
                  Retry
                </button>
              </div>
            ) : activities.length === 0 ? (
              <div className="empty-state">
                <ActivityIcon size={32} />
                <h3>No activities found</h3>
                <p>
                  Try changing your filters or add a new activity.
                </p>
                <button
                  className="submit-btn"
                  onClick={openCreateModal}
                >
                  <Plus size={16} />
                  Add New Activity
                </button>
              </div>
            ) : (
              <>
                <div className="leads-table-wrapper">
                  <table className="leads-table">
                    <thead>
                      <tr>
                        <th>Activity</th>
                        <th>Type</th>
                        <th>Related Record</th>
                        <th>Created By</th>
                        <th>Activity Date</th>
                        <th>Actions</th>
                      </tr>
                    </thead>

                    <tbody>
                      {activities.map((activity) => (
                        <tr key={activity.id}>
                          <td>
                            <div className="lead-name">
                              <strong>{activity.subject}</strong>
                              <small>
                                {activity.description || "No description"}
                              </small>
                            </div>
                          </td>

                          <td>
                            <span
                              className="status-badge active activity-type-badge"
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                justifyContent: "center",
                                gap: "7px",
                                whiteSpace: "nowrap",
                                color: "#334155",
                                fontSize: "14px",
                                fontWeight: 600,
                                textTransform: "capitalize",
                              }}
                            >
                              <span style={{ display: "inline-flex", alignItems: "center", color: "#635bff" }}>
                                {getActivityIcon(activity.type)}
                              </span>
                              {activity.type.replace("_", " ")}
                            </span>
                          </td>

                          <td>
                            <div className="lead-name">
                              <strong>{getRelatedName(activity)}</strong>
                            </div>
                          </td>

                          <td>
                            {activity.creator?.name || "Unknown"}
                          </td>

                          <td>
                            {new Date(
                              activity.activity_at
                            ).toLocaleString()}
                          </td>

                          <td>
                            <div className="lead-actions">
                              <button
                                type="button"
                                className="edit-task-btn"
                                title="Edit activity"
                                onClick={() =>
                                  openEditModal(activity)
                                }
                              >
                                <Pencil size={16} />
                              </button>

                              <button
                                type="button"
                                className="delete-task-btn"
                                title="Delete activity"
                                onClick={() =>
                                  handleDelete(activity.id)
                                }
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="lead-pagination">
                  <span>
                    Showing {activities.length} of {total} activities
                  </span>

                  <div>
                    <button
                      onClick={() =>
                        handlePageChange(currentPage - 1)
                      }
                      disabled={currentPage <= 1}
                    >
                      <ChevronLeft size={16} />
                    </button>

                    <span>
                      Page {currentPage} of {lastPage}
                    </span>

                    <button
                      onClick={() =>
                        handlePageChange(currentPage + 1)
                      }
                      disabled={currentPage >= lastPage}
                    >
                      <ChevronRight size={16} />
                    </button>
                  </div>
                </div>
              </>
            )}
          </section>
        </div>
      </main>

      {showModal && (
        <div
          className="modal-overlay"
          onClick={() => {
            setShowModal(false);
            resetForm();
          }}
        >
          <div
            className="task-modal lead-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <h2>
                  {editingActivity
                    ? "Edit Activity"
                    : "Add New Activity"}
                </h2>
                <p>Enter activity information below.</p>
              </div>

              <button
                type="button"
                className="modal-close"
                onClick={() => {
                  setShowModal(false);
                  resetForm();
                }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveActivity}>
              <div className="form-grid">
                <div className="form-group">
                  <label>Activity Type *</label>
                  <select
                    name="type"
                    value={form.type}
                    onChange={handleFormChange}
                    required
                  >
                    <option value="note">Note</option>
                    <option value="call">Call</option>
                    <option value="meeting">Meeting</option>
                    <option value="follow_up">Follow Up</option>
                    <option value="email">Email</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Activity Date *</label>
                  <input
                    type="datetime-local"
                    name="activity_at"
                    value={form.activity_at}
                    onChange={handleFormChange}
                    required
                  />
                </div>

                <div className="form-group full-width">
                  <label>Subject *</label>
                  <input
                    name="subject"
                    value={form.subject}
                    onChange={handleFormChange}
                    placeholder="Enter activity subject"
                    required
                  />
                </div>

                {!editingActivity && (
                  <>
                    <div className="form-group">
                      <label>Related To *</label>
                      <select
                        name="relation_type"
                        value={form.relation_type}
                        onChange={(event) =>
                          setForm((previous) => ({
                            ...previous,
                            relation_type: event.target.value as RelationType,
                            relation_id: "",
                          }))
                        }
                        required
                      >
                        <option value="lead">Lead</option>
                        <option value="customer">Customer</option>
                        <option value="contact">Contact</option>
                        <option value="task">Task</option>
                      </select>
                    </div>

                    <div className="form-group">
                      <label>Select Record *</label>
                      <select
                        name="relation_id"
                        value={form.relation_id}
                        onChange={handleFormChange}
                        required
                      >
                        <option value="">Select Record</option>
                        {relationOptions.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </>
                )}

                {editingActivity && (
                  <div className="form-group full-width">
                    <label>Related Record</label>
                    <input
                      value={getRelatedName(editingActivity)}
                      disabled
                    />
                  </div>
                )}

                <div className="form-group full-width">
                  <label>Description</label>
                  <textarea
                    name="description"
                    value={form.description}
                    onChange={handleFormChange}
                    placeholder="Enter activity details..."
                    rows={4}
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="cancel-btn"
                  onClick={() => {
                    setShowModal(false);
                    resetForm();
                  }}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="submit-btn"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingActivity
                      ? "Update Activity"
                      : "Create Activity"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Activities;
