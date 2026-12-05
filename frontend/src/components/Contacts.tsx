
import { useEffect, useState } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { menuItems } from "../constants/navigation";

import {
  ArrowUpRight, Trash2, RefreshCw,  Users, Settings, Sparkles,
  MoreHorizontal, X, Menu, Search, Bell, LogOut, Pencil,
  Plus, ChevronLeft, ChevronRight, Star,
} from "lucide-react";

import {
  getContacts, createContact, updateContact, deleteContact,
  getUsers, getCustomers,
  type Contact, type ContactInput, type TeamUser, type Customer,
} from "../lib/api";

function Contacts() {
  const navigate = useNavigate();
  const location = useLocation();

  const [menuOpen, setMenuOpen] = useState(false);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [teamUsers, setTeamUsers] = useState<TeamUser[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [customerFilter, setCustomerFilter] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);

  const [showModal, setShowModal] = useState(false);
  const [editingContact, setEditingContact] = useState<Contact | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState<ContactInput>({
    customer_id: 0,
    assigned_to: null,
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    job_title: "",
    department: "",
    is_primary: false,
    notes: "",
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
      const [usersResponse, customersResponse] = await Promise.all([
        getUsers(token),
        getCustomers(token, { page: 1 }),
      ]);

      setTeamUsers(usersResponse.data);
      setCustomers(customersResponse.data.data);
    } catch (err) {
      console.error("Dropdown data loading failed:", err);
    }
  };

  const loadContacts = async (
    page = currentPage,
    searchValue = search,
    customerValue = customerFilter
  ) => {
    try {
      setLoading(true);
      setError("");

      const token = sessionStorage.getItem("auth_token");
      if (!token) {
        navigate("/login");
        return;
      }

      const response = await getContacts(token, {
        page,
        search: searchValue || undefined,
        customer_id: customerValue ? Number(customerValue) : undefined,
      });

      setContacts(response.data.data);
      setCurrentPage(response.data.current_page);
      setLastPage(response.data.last_page);
      setTotal(response.data.total);
    } catch (err) {
      console.error("Contacts loading failed:", err);
      setError("Unable to load contacts. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadContacts(1, "", "");
    loadInitialData();
  }, []);

  const handleSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSearch(searchInput);
    setCurrentPage(1);
    loadContacts(1, searchInput, customerFilter);
  };

  const handleCustomerFilter = (value: string) => {
    setCustomerFilter(value);
    setCurrentPage(1);
    loadContacts(1, search, value);
  };

  const resetForm = () => {
    setForm({
      customer_id: 0,
      assigned_to: null,
      first_name: "",
      last_name: "",
      email: "",
      phone: "",
      job_title: "",
      department: "",
      is_primary: false,
      notes: "",
    });
    setEditingContact(null);
  };

  const openCreateModal = () => {
    resetForm();
    setShowModal(true);
  };

  const openEditModal = (contact: Contact) => {
    setEditingContact(contact);
    setForm({
      customer_id: contact.customer_id,
      assigned_to: contact.assigned_to,
      first_name: contact.first_name,
      last_name: contact.last_name || "",
      email: contact.email || "",
      phone: contact.phone || "",
      job_title: contact.job_title || "",
      department: contact.department || "",
      is_primary: contact.is_primary,
      notes: contact.notes || "",
    });
    setShowModal(true);
  };

  const handleFormChange = (
    event: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    const { name, value, type } = event.target;
    const checked = (event.target as HTMLInputElement).checked;

    setForm((previous) => ({
      ...previous,
      [name]:
        type === "checkbox"
          ? checked
          : name === "customer_id" || name === "assigned_to"
            ? value ? Number(value) : name === "assigned_to" ? null : 0
            : value,
    }));
  };

  const handleSaveContact = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (!form.customer_id) {
      alert("Please select a customer.");
      return;
    }

    if (!form.first_name.trim()) {
      alert("First name is required.");
      return;
    }

    try {
      setSaving(true);
      const token = sessionStorage.getItem("auth_token");

      if (!token) {
        navigate("/login");
        return;
      }

      const payload: ContactInput = {
        ...form,
        first_name: form.first_name.trim(),
        last_name: form.last_name?.trim() || undefined,
        email: form.email?.trim() || undefined,
        phone: form.phone?.trim() || undefined,
        job_title: form.job_title?.trim() || undefined,
        department: form.department?.trim() || undefined,
        notes: form.notes?.trim() || undefined,
        assigned_to: form.assigned_to || null,
      };

      if (editingContact) {
        await updateContact(token, editingContact.id, payload);
        alert("Contact updated successfully.");
      } else {
        await createContact(token, payload);
        alert("Contact created successfully.");
      }

      setShowModal(false);
      resetForm();
      setCurrentPage(1);
      await loadContacts(1, search, customerFilter);
    } catch (err) {
      console.error("Contact save failed:", err);
      alert(err instanceof Error ? err.message : "Unable to save contact.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Are you sure you want to delete this contact?")) {
      return;
    }

    try {
      const token = sessionStorage.getItem("auth_token");
      if (!token) {
        navigate("/login");
        return;
      }

      await deleteContact(token, id);

      const nextPage =
        contacts.length === 1 && currentPage > 1
          ? currentPage - 1
          : currentPage;

      await loadContacts(nextPage, search, customerFilter);
      alert("Contact deleted successfully.");
    } catch (err) {
      console.error("Contact deletion failed:", err);
      alert("Unable to delete contact.");
    }
  };

  const handlePageChange = (page: number) => {
    if (page < 1 || page > lastPage) return;
    loadContacts(page, search, customerFilter);
  };

  // const menuItems = [
  //   { label: "Dashboard", icon: LayoutDashboard, path: "/dashboard" },
  //   { label: "Leads", icon: Users, path: "/leads" },
  //   { label: "Customers", icon: UserRound, path: "/customers" },
  //   { label: "Contacts", icon: Users, path: "/contacts" },
  //   { label: "Tasks", icon: CheckSquare, path: "/tasks" },
  //   { label: "Reports", icon: BarChart3, path: "/reports" },
  // ];

  return (
    <div className="app-layout">
      {menuOpen && (
        <div className="mobile-overlay" onClick={() => setMenuOpen(false)} />
      )}

      <div className={menuOpen ? "sidebar-holder open" : "sidebar-holder"}>
        <aside className="sidebar">
          <div className="sidebar-brand">
            <div className="brand-icon"><Sparkles size={21} /></div>
            <span>SmartCRM <small>AI</small></span>
            <button className="close-menu" onClick={() => setMenuOpen(false)}>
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
                className={location.pathname === item.path ? "active" : ""}
              >
                <item.icon size={19} />
                {item.label}
              </Link>
            ))}
          </nav>

          <p className="menu-heading settings-heading">PREFERENCES</p>
          <nav className="side-nav">
            <Link to="/settings" onClick={() => setMenuOpen(false)}>
              <Settings size={19} /> Settings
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
          <button className="mobile-menu" onClick={() => setMenuOpen(true)}>
            <Menu />
          </button>

          <div className="breadcrumb">
            Workspace <span>/</span> <strong>Contacts</strong>
          </div>

          <div className="topbar-actions">
            <div className="search-box">
              <Search size={17} />
              <input placeholder="Search anything..." />
            </div>
            <button className="icon-btn notification">
              <Bell size={19} /><i />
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
              <h1>Contact Management</h1>
              <p>Manage people and contacts associated with your customers.</p>
            </div>
            <button className="submit-btn" onClick={openCreateModal}>
              <Plus size={17} /> Add New Contact
            </button>
          </div>

          <section className="panel tasks-panel">
            <div className="panel-heading">
              <div>
                <h3>All Contacts ({total})</h3>
                <p>View and manage your contact directory</p>
              </div>
              <button
                className="text-btn"
                onClick={() => loadContacts(currentPage)}
                disabled={loading}
              >
                <RefreshCw size={15} /> Refresh
              </button>
            </div>

            <div className="lead-toolbar">
              <form className="lead-search-form" onSubmit={handleSearch}>
                <Search size={17} />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Search name, email, phone or job title..."
                />
                <button type="submit">Search</button>
              </form>

              <select
                value={customerFilter}
                onChange={(event) => handleCustomerFilter(event.target.value)}
                aria-label="Filter by customer"
              >
                <option value="">All Customers</option>
                {customers.map((customer) => (
                  <option key={customer.id} value={customer.id}>
                    {customer.first_name} {customer.last_name || ""}
                    {customer.company ? ` - ${customer.company}` : ""}
                  </option>
                ))}
              </select>
            </div>

            {loading ? (
              <p className="lead-message">Loading contacts...</p>
            ) : error ? (
              <div className="lead-message error-message">
                {error}
                <button onClick={() => loadContacts(currentPage)}>Retry</button>
              </div>
            ) : contacts.length === 0 ? (
              <div className="empty-state">
                <Users size={32} />
                <h3>No contacts found</h3>
                <p>Try changing your search or filters, or add a new contact.</p>
                <button className="submit-btn" onClick={openCreateModal}>
                  <Plus size={16} /> Add New Contact
                </button>
              </div>
            ) : (
              <>
                <div className="leads-table-wrapper">
                  <table className="leads-table">
                    <thead>
                      <tr>
                        <th>Contact</th>
                        <th>Customer</th>
                        <th>Contact Details</th>
                        <th>Primary</th>
                        <th>Assigned To</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {contacts.map((contact) => (
                        <tr key={contact.id}>
                          <td>
                            <div className="lead-name">
                              <strong>
                                {contact.first_name} {contact.last_name || ""}
                              </strong>
                              <small>{contact.job_title || "No job title"}</small>
                            </div>
                          </td>
                          <td>
                            <div className="lead-name">
                              <strong>
                                {contact.customer
                                  ? `${contact.customer.first_name} ${contact.customer.last_name || ""}`
                                  : "Unknown customer"}
                              </strong>
                              <small>{contact.customer?.company || ""}</small>
                            </div>
                          </td>
                          <td>
                            <div className="lead-contact">
                              <span>{contact.email || "No email"}</span>
                              <small>{contact.phone || "No phone"}</small>
                            </div>
                          </td>
                          <td>
                            {contact.is_primary ? (
                              <span className="status-badge active">
                                <Star size={13} /> Primary
                              </span>
                            ) : (
                              <span className="status-badge inactive">No</span>
                            )}
                          </td>
                          <td>{contact.assigned_user?.name || "Unassigned"}</td>
                          <td>
                            <div className="lead-actions">
                              <button
                                type="button"
                                className="edit-task-btn"
                                title="Edit contact"
                                onClick={() => openEditModal(contact)}
                              >
                                <Pencil size={16} />
                              </button>
                              <button
                                type="button"
                                className="delete-task-btn"
                                title="Delete contact"
                                onClick={() => handleDelete(contact.id)}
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
                  <span>Showing {contacts.length} of {total} contacts</span>
                  <div>
                    <button
                      onClick={() => handlePageChange(currentPage - 1)}
                      disabled={currentPage <= 1}
                    >
                      <ChevronLeft size={16} />
                    </button>
                    <span>Page {currentPage} of {lastPage}</span>
                    <button
                      onClick={() => handlePageChange(currentPage + 1)}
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
                <h2>{editingContact ? "Edit Contact" : "Add New Contact"}</h2>
                <p>Enter contact information below.</p>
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

            <form onSubmit={handleSaveContact}>
              <div className="form-grid">
                <div className="form-group full-width">
                  <label>Customer *</label>
                  <select
                    name="customer_id"
                    value={form.customer_id || ""}
                    onChange={handleFormChange}
                    required
                  >
                    <option value="">Select Customer</option>
                    {customers.map((customer) => (
                      <option key={customer.id} value={customer.id}>
                        {customer.first_name} {customer.last_name || ""}
                        {customer.company ? ` - ${customer.company}` : ""}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label>First Name *</label>
                  <input
                    name="first_name"
                    value={form.first_name}
                    onChange={handleFormChange}
                    placeholder="Enter first name"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Last Name</label>
                  <input
                    name="last_name"
                    value={form.last_name || ""}
                    onChange={handleFormChange}
                    placeholder="Enter last name"
                  />
                </div>

                <div className="form-group">
                  <label>Email</label>
                  <input
                    type="email"
                    name="email"
                    value={form.email || ""}
                    onChange={handleFormChange}
                    placeholder="contact@example.com"
                  />
                </div>

                <div className="form-group">
                  <label>Phone</label>
                  <input
                    name="phone"
                    value={form.phone || ""}
                    onChange={handleFormChange}
                    placeholder="Phone number"
                  />
                </div>

                <div className="form-group">
                  <label>Job Title</label>
                  <input
                    name="job_title"
                    value={form.job_title || ""}
                    onChange={handleFormChange}
                    placeholder="e.g. Marketing Manager"
                  />
                </div>

                <div className="form-group">
                  <label>Department</label>
                  <input
                    name="department"
                    value={form.department || ""}
                    onChange={handleFormChange}
                    placeholder="e.g. Marketing"
                  />
                </div>

                <div className="form-group">
                  <label>Assigned To</label>
                  <select
                    name="assigned_to"
                    value={form.assigned_to ?? ""}
                    onChange={handleFormChange}
                  >
                    <option value="">Unassigned</option>
                    {teamUsers.map((user) => (
                      <option key={user.id} value={user.id}>
                        {user.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="contact-primary-label">
                    <input
                      type="checkbox"
                      name="is_primary"
                      checked={!!form.is_primary}
                      onChange={handleFormChange}
                    />
                    Primary Contact
                  </label>
                </div>

                <div className="form-group full-width">
                  <label>Notes</label>
                  <textarea
                    name="notes"
                    value={form.notes || ""}
                    onChange={handleFormChange}
                    placeholder="Additional contact notes"
                    rows={3}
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
                    : editingContact
                      ? "Update Contact"
                      : "Create Contact"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Contacts;
