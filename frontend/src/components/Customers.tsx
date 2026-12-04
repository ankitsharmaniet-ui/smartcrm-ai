
import { useEffect, useState } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { menuItems } from "../constants/navigation";

import {
  ArrowUpRight,
  Trash2,
  RefreshCw,
  LayoutDashboard,
  Users,
  UserRound,
  CheckSquare,
  BarChart3,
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
  Eye,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import {
  getCustomers,
  createCustomer,
  updateCustomer,
  deleteCustomer,
  getUsers,
  type Customer,
  type CustomerInput,
  type TeamUser,
} from "../lib/api";

function Customers() {
  const navigate = useNavigate();
  const location = useLocation();

  const [menuOpen, setMenuOpen] = useState(false);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [teamUsers, setTeamUsers] = useState<TeamUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);

  const [showModal, setShowModal] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState<CustomerInput>({
    first_name: "",
    last_name: "",
    company: "",
    email: "",
    phone: "",
    website: "",
    address: "",
    status: "active",
    notes: "",
    assigned_to: undefined,
  });

  const [currentUser] = useState<{ name?: string } | null>(() => {
    const storedUser = sessionStorage.getItem("auth_user");

    try {
      return storedUser ? JSON.parse(storedUser) : null;
    } catch {
      return null;
    }
  });

  const handleLogout = () => {
    sessionStorage.removeItem("auth_token");
    sessionStorage.removeItem("auth_user");
    navigate("/login", { replace: true });
  };

  const loadTeamUsers = async () => {
    try {
      const token = sessionStorage.getItem("auth_token");
      if (!token) return;

      const response = await getUsers(token);
      setTeamUsers(response.data);
    } catch (err) {
      console.error("Team users loading failed:", err);
    }
  };

  const loadCustomers = async (
    page = currentPage,
    searchValue = search,
    statusValue = statusFilter
  ) => {
    try {
      setLoading(true);
      setError("");

      const token = sessionStorage.getItem("auth_token");

      if (!token) {
        navigate("/login");
        return;
      }

      const response = await getCustomers(token, {
        page,
        search: searchValue || undefined,
        status: statusValue || undefined,
      });

      setCustomers(response.data.data);
      setCurrentPage(response.data.current_page);
      setLastPage(response.data.last_page);
      setTotal(response.data.total);
    } catch (err) {
      console.error("Customers loading failed:", err);
      setError("Unable to load customers. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCustomers(1, "", "");
    loadTeamUsers();
  }, []);

  const handleSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSearch(searchInput);
    setCurrentPage(1);
    loadCustomers(1, searchInput, statusFilter);
  };

  const handleStatusFilter = (value: string) => {
    setStatusFilter(value);
    setCurrentPage(1);
    loadCustomers(1, search, value);
  };

  const resetForm = () => {
    setForm({
      first_name: "",
      last_name: "",
      company: "",
      email: "",
      phone: "",
      website: "",
      address: "",
      status: "active",
      notes: "",
      assigned_to: undefined,
    });

    setEditingCustomer(null);
  };

  const openCreateModal = () => {
    resetForm();
    setShowModal(true);
  };

  const openEditModal = (customer: Customer) => {
    setEditingCustomer(customer);

    setForm({
      first_name: customer.first_name,
      last_name: customer.last_name || "",
      company: customer.company || "",
      email: customer.email || "",
      phone: customer.phone || "",
      website: customer.website || "",
      address: customer.address || "",
      status: customer.status,
      notes: customer.notes || "",
      assigned_to: customer.assigned_to || undefined,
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
      [name]: name === "assigned_to" ? (value ? Number(value) : null) : value,
    }));
  };

  const handleSaveCustomer = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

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

      const payload: CustomerInput = {
        ...form,
        first_name: form.first_name.trim(),
        last_name: form.last_name?.trim() || undefined,
        company: form.company?.trim() || undefined,
        email: form.email?.trim() || undefined,
        phone: form.phone?.trim() || undefined,
        website: form.website?.trim() || undefined,
        address: form.address?.trim() || undefined,
        notes: form.notes?.trim() || undefined,
        assigned_to: form.assigned_to || null,
      };

      if (editingCustomer) {
        await updateCustomer(token, editingCustomer.id, payload);
        alert("Customer updated successfully.");
      } else {
        await createCustomer(token, payload);
        alert("Customer created successfully.");
      }

      setShowModal(false);
      resetForm();
      setCurrentPage(1);
      await loadCustomers(1, search, statusFilter);
    } catch (err) {
      console.error("Customer save failed:", err);
      alert(
        err instanceof Error ? err.message : "Unable to save customer."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (customerId: number) => {
    if (!window.confirm("Are you sure you want to delete this customer?")) {
      return;
    }

    try {
      const token = sessionStorage.getItem("auth_token");

      if (!token) {
        navigate("/login");
        return;
      }

      await deleteCustomer(token, customerId);

      const nextPage =
        customers.length === 1 && currentPage > 1
          ? currentPage - 1
          : currentPage;

      setCurrentPage(nextPage);
      await loadCustomers(nextPage, search, statusFilter);

      alert("Customer deleted successfully.");
    } catch (err) {
      console.error("Customer deletion failed:", err);
      alert("Unable to delete customer.");
    }
  };

  const handlePageChange = (page: number) => {
    if (page < 1 || page > lastPage) return;

    setCurrentPage(page);
    loadCustomers(page, search, statusFilter);
  };

  // const menuItems = [
  //   { label: "Dashboard", icon: LayoutDashboard, path: "/dashboard" },
  //   { label: "Leads", icon: Users, path: "/leads" },
  //   { label: "Customers", icon: UserRound, path: "/customers" },
  //   { label: "Contacts", icon: Users, path: "/contacts" },
  //   { label: "Tasks", icon: CheckSquare, path: "/tasks" },
  //   { label: "Reports", icon: BarChart3, path: "/reports" },
  // ];

  const formatStatus = (status: string) =>
    status.replace("_", " ").replace(/\b\w/g, (c) => c.toUpperCase());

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
            Workspace <span>/</span> <strong>Customers</strong>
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
              <h1>Customer Management</h1>
              <p>Manage and maintain your customer relationships.</p>
            </div>

            <button className="submit-btn" onClick={openCreateModal}>
              <Plus size={17} /> Add New Customer
            </button>
          </div>

          <section className="panel tasks-panel">
            <div className="panel-heading">
              <div>
                <h3>All Customers ({total})</h3>
                <p>View and manage your existing customers</p>
              </div>

              <button
                className="text-btn"
                onClick={() => loadCustomers(currentPage)}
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
                  placeholder="Search name, company, email or phone..."
                />
                <button type="submit">Search</button>
              </form>

              <select
                value={statusFilter}
                onChange={(event) => handleStatusFilter(event.target.value)}
                aria-label="Filter by status"
              >
                <option value="">All Statuses</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="prospect">Prospect</option>
              </select>
            </div>

            {loading ? (
              <p className="lead-message">Loading customers...</p>
            ) : error ? (
              <div className="lead-message error-message">
                {error}
                <button onClick={() => loadCustomers(currentPage)}>
                  Retry
                </button>
              </div>
            ) : customers.length === 0 ? (
              <div className="empty-state">
                <UserRound size={32} />
                <h3>No customers found</h3>
                <p>Try changing your search or filters, or add a new customer.</p>
                <button className="submit-btn" onClick={openCreateModal}>
                  <Plus size={16} /> Add New Customer
                </button>
              </div>
            ) : (
              <>
                <div className="leads-table-wrapper">
                  <table className="leads-table">
                    <thead>
                      <tr>
                        <th>Customer</th>
                        <th>Company</th>
                        <th>Contact</th>
                        <th>Status</th>
                        <th>Assigned To</th>
                        <th>Actions</th>
                      </tr>
                    </thead>

                    <tbody>
                      {customers.map((customer) => (
                        <tr key={customer.id}>
                          <td>
                            <div className="lead-name">
                              <strong>
                                {customer.first_name} {customer.last_name || ""}
                              </strong>
                              <small>
                                {customer.website || "No website"}
                              </small>
                            </div>
                          </td>

                          <td>{customer.company || "—"}</td>

                          <td>
                            <div className="lead-contact">
                              <span>{customer.email || "No email"}</span>
                              <small>{customer.phone || "No phone"}</small>
                            </div>
                          </td>

                          <td>
                            <span className={`status-badge ${customer.status}`}>
                              {formatStatus(customer.status)}
                            </span>
                          </td>

                          <td>
                            {customer.assigned_user?.name || "Unassigned"}
                          </td>

                          <td>
                            <div className="lead-actions">
                              <button
                                type="button"
                                className="edit-task-btn"
                                title="View customer details"
                                onClick={() =>
                                  navigate(`/customers/${customer.id}`)
                                }
                              >
                                <Eye size={16} />
                              </button>

                              <button
                                type="button"
                                className="edit-task-btn"
                                title="Edit customer"
                                onClick={() => openEditModal(customer)}
                              >
                                <Pencil size={16} />
                              </button>

                              <button
                                type="button"
                                className="delete-task-btn"
                                title="Delete customer"
                                onClick={() => handleDelete(customer.id)}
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
                    Showing {customers.length} of {total} customers
                  </span>

                  <div>
                    <button
                      onClick={() => handlePageChange(currentPage - 1)}
                      disabled={currentPage <= 1}
                    >
                      <ChevronLeft size={16} />
                    </button>

                    <span>
                      Page {currentPage} of {lastPage}
                    </span>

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
          <div className="task-modal lead-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2>
                  {editingCustomer ? "Edit Customer" : "Add New Customer"}
                </h2>
                <p>Enter customer information below.</p>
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

            <form onSubmit={handleSaveCustomer}>
              <div className="form-grid">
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
                  <label>Company</label>
                  <input
                    name="company"
                    value={form.company || ""}
                    onChange={handleFormChange}
                    placeholder="Company name"
                  />
                </div>

                <div className="form-group">
                  <label>Email</label>
                  <input
                    type="email"
                    name="email"
                    value={form.email || ""}
                    onChange={handleFormChange}
                    placeholder="customer@example.com"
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
                  <label>Website</label>
                  <input
                    name="website"
                    value={form.website || ""}
                    onChange={handleFormChange}
                    placeholder="https://example.com"
                  />
                </div>

                <div className="form-group">
                  <label>Status</label>
                  <select
                    name="status"
                    value={form.status || "active"}
                    onChange={handleFormChange}
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                    <option value="prospect">Prospect</option>
                  </select>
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

                <div className="form-group full-width">
                  <label>Address</label>
                  <textarea
                    name="address"
                    value={form.address || ""}
                    onChange={handleFormChange}
                    placeholder="Customer address"
                    rows={2}
                  />
                </div>

                <div className="form-group full-width">
                  <label>Notes</label>
                  <textarea
                    name="notes"
                    value={form.notes || ""}
                    onChange={handleFormChange}
                    placeholder="Additional customer notes"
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
                    : editingCustomer
                      ? "Update Customer"
                      : "Create Customer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Customers;
