
import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Plus, Search, RefreshCw, Pencil, Trash2, X,
  Menu, LogOut, Sparkles, Bell, UserCog,
} from "lucide-react";

import {
  getUsers,
  createUser,
  updateUser,
  deleteUser,
  type TeamUser,
} from "../lib/api";
import { menuItems } from "../constants/navigation";

type TeamRole = "admin" | "manager" | "sales_rep";

interface TeamForm {
  name: string;
  email: string;
  password: string;
  role: TeamRole;
}

const emptyForm: TeamForm = {
  name: "",
  email: "",
  password: "",
  role: "sales_rep",
};

function Team() {
  const navigate = useNavigate();
  const location = useLocation();

  const [team, setTeam] = useState<TeamUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [menuOpen, setMenuOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState<TeamUser | null>(null);
  const [form, setForm] = useState<TeamForm>(emptyForm);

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

  const loadTeam = async () => {
    const token = sessionStorage.getItem("auth_token");

    if (!token) {
      navigate("/login");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await getUsers(token);
      setTeam(response.data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load team members."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTeam();
  }, []);

  const filteredTeam = useMemo(() => {
    return team.filter((member) => {
      const searchValue = search.toLowerCase();

      const matchesSearch =
        member.name.toLowerCase().includes(searchValue) ||
        member.email.toLowerCase().includes(searchValue);

      const matchesRole =
        !roleFilter || member.role === roleFilter;

      return matchesSearch && matchesRole;
    });
  }, [team, search, roleFilter]);

  const openCreateModal = () => {
    setEditingUser(null);
    setForm(emptyForm);
    setError("");
    setSuccess("");
    setShowModal(true);
  };

  const openEditModal = (member: TeamUser) => {
    setEditingUser(member);
    setForm({
      name: member.name,
      email: member.email,
      password: "",
      role:
        member.role === "admin" || member.role === "manager"
          ? member.role
          : "sales_rep",
    });
    setError("");
    setSuccess("");
    setShowModal(true);
  };

  const closeModal = () => {
    if (saving) return;

    setShowModal(false);
    setEditingUser(null);
    setForm(emptyForm);
    setError("");
  };

  const handleFormSubmit = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    const token = sessionStorage.getItem("auth_token");

    if (!token) {
      navigate("/login");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      if (editingUser) {
        await updateUser(token, editingUser.id, {
          name: form.name.trim(),
          email: form.email.trim(),
          role: form.role,
          ...(form.password.trim()
            ? { password: form.password }
            : {}),
        });

        setSuccess("Team member updated successfully.");
      } else {
        await createUser(token, {
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
          role: form.role,
        });

        setSuccess("Team member created successfully.");
      }

      setShowModal(false);
      setEditingUser(null);
      setForm(emptyForm);
      await loadTeam();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save team member."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (member: TeamUser) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${member.name}?`
    );

    if (!confirmed) return;

    const token = sessionStorage.getItem("auth_token");

    if (!token) {
      navigate("/login");
      return;
    }

    try {
      setError("");
      setSuccess("");

      await deleteUser(token, member.id);

      setSuccess("Team member deleted successfully.");
      await loadTeam();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to delete team member."
      );
    }
  };

  const getRoleLabel = (role: string) => {
    switch (role) {
      case "owner":
        return "Owner";
      case "admin":
        return "Admin";
      case "manager":
        return "Manager";
      default:
        return "Sales Rep";
    }
  };

  return (
    <div className="dashboard-layout">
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
            <span>SmartCRM <small>AI</small></span>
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

          <div className="sidebar-bottom">
            <div className="upgrade-card">
              <Sparkles size={20} />
              <strong>Unlock AI features</strong>
              <p>Work smarter with AI-powered insights.</p>
              <button>
                Explore features
              </button>
            </div>

            <div className="sidebar-profile">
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
            Workspace <span>/</span> <strong>Team</strong>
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
              <h1>Team Management</h1>
              <p>Manage your team members, roles and access.</p>
            </div>

            <button
              className="submit-btn"
              onClick={openCreateModal}
            >
              <Plus size={17} /> Add Team Member
            </button>
          </div>

          {success && (
            <div className="status-badge active" role="status">
              {success}
            </div>
          )}

          {error && !showModal && (
            <div className="lead-message error-message" role="alert">
              {error}
              <button onClick={loadTeam}>Retry</button>
            </div>
          )}

          <section className="panel tasks-panel">
            <div className="panel-heading">
              <div>
                <h3>Team Members ({filteredTeam.length})</h3>
                <p>View and manage your organization team</p>
              </div>

              <button
                className="text-btn"
                onClick={loadTeam}
                disabled={loading}
              >
                <RefreshCw size={15} /> Refresh
              </button>
            </div>

            <div className="lead-toolbar">
              <div className="lead-search-form">
                <Search size={17} />
                <input
                  type="text"
                  placeholder="Search name or email..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </div>

              <select
                value={roleFilter}
                onChange={(event) => setRoleFilter(event.target.value)}
                aria-label="Filter by role"
              >
                <option value="">All Roles</option>
                <option value="owner">Owner</option>
                <option value="admin">Admin</option>
                <option value="manager">Manager</option>
                <option value="sales_rep">Sales Rep</option>
              </select>
            </div>

            {loading ? (
              <p className="lead-message">Loading team members...</p>
            ) : filteredTeam.length === 0 ? (
              <div className="empty-state">
                <UserCog size={32} />
                <h3>No team members found</h3>
                <p>Try another search or add a new team member.</p>
                <button
                  className="submit-btn"
                  onClick={openCreateModal}
                >
                  <Plus size={16} /> Add Team Member
                </button>
              </div>
            ) : (
              <div className="leads-table-wrapper">
                <table className="leads-table">
                  <thead>
                    <tr>
                      <th>Team Member</th>
                      <th>Email</th>
                      <th>Role</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredTeam.map((member) => (
                      <tr key={member.id}>
                        <td>
                          <div className="lead-name">
                            <strong>{member.name}</strong>
                            <small>Team member #{member.id}</small>
                          </div>
                        </td>

                        <td>
                          <div className="">
                            <span>{member.email}</span>
                          </div>
                        </td>

                        <td>
                          <span className="status-badge active">
                            {getRoleLabel(member.role)}
                          </span>
                        </td>

                        <td>
                          <div className="lead-actions">
                            {member.role !== "owner" && (
                              <>
                                <button
                                    type="button"
                                    className="edit-task-btn"
                                    onClick={() => openEditModal(member)}
                                    title="Edit member"
                                    >
                                    <Pencil size={16} />
                                    </button>
                             <button
                                type="button"
                                className="delete-task-btn" 
                                onClick={() => handleDelete(member)}
                                title="Delete member"
                                >
                                <Trash2 size={16} />
                                </button>
                              </>
                            )}

                            {member.role === "owner" && (
                              <span className="muted">
                                Protected account
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <footer className="dashboard-footer">
            © 2026 SmartCRM AI
            <span>Built for smarter customer relationships.</span>
          </footer>
        </div>
      </main>

      {showModal && (
        <div className="modal-overlay">
          <div className="task-modal lead-modal">
            <div className="modal-header">
              <div>
                <h2>
                  {editingUser ? "Edit Team Member" : "Add Team Member"}
                </h2>
                <p>
                  {editingUser
                    ? "Update team member details and role."
                    : "Add a new member to your organization."}
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                aria-label="Close form"
                disabled={saving}
              >
                <X />
              </button>
            </div>

            <form onSubmit={handleFormSubmit}>
              <div className="form-group">
                <label htmlFor="team-name">Full Name *</label>
                <input
                  id="team-name"
                  type="text"
                  value={form.name}
                  onChange={(event) =>
                    setForm({ ...form, name: event.target.value })
                  }
                  placeholder="Enter full name"
                  maxLength={255}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="team-email">Email Address *</label>
                <input
                  id="team-email"
                  type="email"
                  value={form.email}
                  onChange={(event) =>
                    setForm({ ...form, email: event.target.value })
                  }
                  placeholder="name@company.com"
                  maxLength={255}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="team-password">
                  Password {editingUser ? "(Leave blank to keep current)" : "*"}
                </label>
                <input
                  id="team-password"
                  type="password"
                  value={form.password}
                  onChange={(event) =>
                    setForm({ ...form, password: event.target.value })
                  }
                  placeholder={
                    editingUser ? "Optional new password" : "Minimum 8 characters"
                  }
                  minLength={8}
                  required={!editingUser}
                  autoComplete="new-password"
                />
              </div>

              <div className="form-group">
                <label htmlFor="team-role">Role *</label>
                <select
                  id="team-role"
                  value={form.role}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      role: event.target.value as TeamRole,
                    })
                  }
                  required
                >
                  <option value="admin">Admin</option>
                  <option value="manager">Manager</option>
                  <option value="sales_rep">Sales Representative</option>
                </select>
              </div>

              {error && (
                <p className="form-error" role="alert">
                  {error}
                </p>
              )}

              <div className="modal-actions">
                <button
                  type="button"
                  className="cancel-btn"
                  onClick={closeModal}
                  disabled={saving}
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
                    : editingUser
                      ? "Update Member"
                      : "Create Member"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Team;
