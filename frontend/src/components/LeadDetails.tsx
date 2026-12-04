
import { useEffect, useState, type FormEvent } from "react";
import {
  useNavigate,
  useParams,
  useLocation,
  Link,
} from "react-router-dom";
import { menuItems } from "../constants/navigation";

import {
  Sparkles,
  LayoutDashboard,
  Users,
  UserRound,
  CheckSquare,
  BarChart3,
  Settings,
  MoreHorizontal,
  X,
  Menu,
  Search,
  Bell,
  LogOut,
  ArrowLeft,
  ArrowUpRight,
  Plus,
  CalendarDays,
  Building2,
  Mail,
  Phone,
  User,
  Clock,
  FileText,
} from "lucide-react";

import {
  getLeadById,
  getLeadActivities,
  createLeadActivity,
  type Lead,
  type LeadActivity,
} from "../lib/api";

function LeadDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const token = sessionStorage.getItem("auth_token") || "";
  const leadId = Number(id);

  const [menuOpen, setMenuOpen] = useState(false);

  const [currentUser] = useState<{ name?: string } | null>(() => {
    const storedUser = sessionStorage.getItem("auth_user");

    try {
      return storedUser ? JSON.parse(storedUser) : null;
    } catch {
      return null;
    }
  });

  const [lead, setLead] = useState<Lead | null>(null);
  const [activities, setActivities] = useState<LeadActivity[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [type, setType] =
    useState<LeadActivity["type"]>("note");

  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");

  // const menuItems = [
  //   { label: "Dashboard", icon: LayoutDashboard, path: "/dashboard" },
  //   { label: "Leads", icon: Users, path: "/leads" },
  //   { label: "Customers", icon: UserRound, path: "/customers" },
  //   { label: "Contacts", icon: Users, path: "/contacts" },
  //   { label: "Tasks", icon: CheckSquare, path: "/tasks" },
  //   { label: "Reports", icon: BarChart3, path: "/reports" },
  // ];

  const handleLogout = () => {
    sessionStorage.removeItem("auth_token");
    sessionStorage.removeItem("auth_user");
    navigate("/login", { replace: true });
  };

  const loadLeadDetails = async () => {
    try {
      setLoading(true);
      setError("");

      const [leadResponse, activityResponse] = await Promise.all([
        getLeadById(token, leadId),
        getLeadActivities(token, leadId),
      ]);

      setLead(leadResponse.data);
      setActivities(activityResponse.data.data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load lead details."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!token) {
      navigate("/login");
      return;
    }

    if (!id || !Number.isInteger(leadId) || leadId <= 0) {
      setError("Invalid lead ID.");
      setLoading(false);
      return;
    }

    loadLeadDetails();
  }, [id]);

  const handleAddActivity = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (!subject.trim()) {
      setError("Please enter an activity subject.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      await createLeadActivity(token, leadId, {
        type,
        subject: subject.trim(),
        description: description.trim(),
      });

      setSubject("");
      setDescription("");
      setType("note");

      setSuccess("Activity added successfully.");

      await loadLeadDetails();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to add activity."
      );
    } finally {
      setSaving(false);
    }
  };

  const fullName = lead
    ? `${lead.first_name} ${lead.last_name || ""}`.trim()
    : "";

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatDateTime = (date: string) => {
    return new Date(date).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const detailItems = lead
    ? [
        {
          label: "Email Address",
          value: lead.email || "Not provided",
          icon: Mail,
        },
        {
          label: "Phone Number",
          value: lead.phone || "Not provided",
          icon: Phone,
        },
        {
          label: "Company",
          value: lead.company || "Not provided",
          icon: Building2,
        },
        {
          label: "Job Title",
          value: lead.job_title || "Not provided",
          icon: User,
        },
        {
          label: "Lead Source",
          value: lead.source || "Not provided",
          icon: FileText,
        },
        {
          label: "Assigned To",
          value: lead.assigned_user?.name || "Unassigned",
          icon: Users,
        },
      ]
    : [];

  return (
    <div className="app-layout">
      {menuOpen && (
        <div
          className="mobile-overlay"
          onClick={() => setMenuOpen(false)}
        />
      )}

      {/* SIDEBAR */}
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
              type="button"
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
                  location.pathname.startsWith(item.path)
                    ? "active"
                    : ""
                }
              >
                <item.icon size={19} />
                {item.label}
              </Link>
            ))}
          </nav>

          <p className="menu-heading settings-heading">
            PREFERENCES
          </p>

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

              <p>
                Work smarter with AI-powered insights.
              </p>

              <button type="button">
                Explore features <ArrowUpRight size={14} />
              </button>
            </div>

            <div className="profile-row">
              <div className="profile-avatar">
                {currentUser?.name?.charAt(0).toUpperCase() || "A"}
              </div>

              <div>
                <strong>
                  {currentUser?.name || "Admin User"}
                </strong>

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

      {/* MAIN AREA */}
      <main className="main-area">

        {/* HEADER */}
        <header className="topbar">
          <button
            className="mobile-menu"
            type="button"
            onClick={() => setMenuOpen(true)}
          >
            <Menu />
          </button>

          <div className="breadcrumb">
            Workspace <span>/</span>
            <Link to="/leads">Leads</Link>
            <span>/</span>
            <strong>Lead Details</strong>
          </div>

          <div className="topbar-actions">
            <div className="search-box">
              <Search size={17} />
              <input placeholder="Search anything..." />
            </div>

            <button
              type="button"
              className="icon-btn notification"
            >
              <Bell size={19} />
              <i />
            </button>

            <div className="top-profile">
              <div className="profile-avatar">
                {currentUser?.name?.charAt(0).toUpperCase() || "A"}
              </div>

              <span>
                {currentUser?.name || "Admin User"}
              </span>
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

        {/* PAGE CONTENT */}
        <div className="dashboard-content">

          {loading ? (
            <section className="panel tasks-panel">
              <p className="lead-message">
                Loading lead details...
              </p>
            </section>
          ) : !lead ? (
            <section className="panel tasks-panel">
              <div className="empty-state">
                <Users size={36} />

                <h3>Lead not found</h3>

                <p>
                  {error || "Unable to find this lead."}
                </p>

                <button
                  className="submit-btn"
                  type="button"
                  onClick={() => navigate("/leads")}
                >
                  <ArrowLeft size={16} />
                  Back to Leads
                </button>
              </div>
            </section>
          ) : (
            <>
              {/* PAGE HEADING */}
              <div className="page-heading">
                <div>
                  <p className="lead-breadcrumb">
                    CRM / Leads / Lead Details
                  </p>

                  <h1>{fullName}</h1>

                  <p>
                    View lead information and manage your interactions.
                  </p>
                </div>

                <button
                  type="button"
                  className="submit-btn"
                  onClick={() => navigate("/leads")}
                >
                  <ArrowLeft size={17} />
                  Back to Leads
                </button>
              </div>

              {error && (
                <div className="lead-alert error-message" role="alert">
                  {error}
                </div>
              )}

              {success && (
                <div className="lead-alert success-message" role="status">
                  {success}
                </div>
              )}

              {/* LEAD SUMMARY */}
              <section className="panel lead-summary-panel">
                <div className="lead-summary">
                  <div className="lead-summary-avatar">
                    {fullName.charAt(0).toUpperCase()}
                  </div>

                  <div className="lead-summary-info">
                    <h2>{fullName}</h2>

                    <p>
                      {lead.company || "No company added"}
                    </p>

                    <div className="lead-summary-meta">
                      <span>
                        <Mail size={14} />
                        {lead.email || "No email"}
                      </span>

                      <span>
                        <Phone size={14} />
                        {lead.phone || "No phone"}
                      </span>
                    </div>
                  </div>

                  <span
                    className={`status-badge ${lead.status}`}
                  >
                    {lead.status.replace("_", " ")}
                  </span>
                </div>
              </section>

              {/* LEAD INFORMATION */}
              <section className="panel lead-details-panel">
                <div className="panel-heading">
                  <div>
                    <h3>Lead Information</h3>
                    <p>
                      Complete details about this potential customer.
                    </p>
                  </div>
                </div>

                <div className="lead-details-grid">
                  {detailItems.map((item) => (
                    <div
                      className="lead-detail-item"
                      key={item.label}
                    >
                      <div className="lead-detail-icon">
                        <item.icon size={18} />
                      </div>

                      <div>
                        <small>{item.label}</small>
                        <strong>{item.value}</strong>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="lead-notes-box">
                  <div className="lead-notes-title">
                    <FileText size={17} />
                    <strong>Lead Notes</strong>
                  </div>

                  <p>
                    {lead.notes || "No lead notes available."}
                  </p>
                </div>

                <div className="lead-created-info">
                  <CalendarDays size={15} />
                  Created on: {formatDate(lead.created_at)}
                </div>
              </section>

              {/* ADD ACTIVITY */}
              <section className="panel lead-activity-panel">
                <div className="panel-heading">
                  <div>
                    <h3>Add New Activity</h3>
                    <p>
                      Record calls, meetings, notes and follow-ups.
                    </p>
                  </div>
                </div>

                <form onSubmit={handleAddActivity}>
                  <div className="lead-activity-form-grid">
                    <div className="form-group">
                      <label>Activity Type</label>

                      <select
                        value={type}
                        onChange={(event) =>
                          setType(
                            event.target.value as LeadActivity["type"]
                          )
                        }
                      >
                        <option value="note">Note</option>
                        <option value="call">Call</option>
                        <option value="meeting">Meeting</option>
                        <option value="email">Email</option>
                        <option value="follow_up">Follow-up</option>
                      </select>
                    </div>

                    <div className="form-group">
                      <label>Subject</label>

                      <input
                        type="text"
                        value={subject}
                        onChange={(event) =>
                          setSubject(event.target.value)
                        }
                        placeholder="Enter activity subject"
                        required
                      />
                    </div>
                  </div>

                  <div className="form-group lead-activity-description">
                    <label>Description</label>

                    <textarea
                      rows={4}
                      value={description}
                      onChange={(event) =>
                        setDescription(event.target.value)
                      }
                      placeholder="Write activity details..."
                    />
                  </div>

                  <button
                    type="submit"
                    className="submit-btn"
                    disabled={saving}
                  >
                    <Plus size={17} />
                    {saving ? "Saving..." : "Add Activity"}
                  </button>
                </form>
              </section>

              {/* ACTIVITY TIMELINE */}
              <section className="panel lead-timeline-panel">
                <div className="panel-heading">
                  <div>
                    <h3>Activity Timeline</h3>
                    <p>
                      History of all interactions with this lead.
                    </p>
                  </div>

                  <span className="activity-count">
                    {activities.length} Activities
                  </span>
                </div>

                {activities.length === 0 ? (
                  <div className="lead-empty-activities">
                    <Clock size={30} />

                    <h3>No activities yet</h3>

                    <p>
                      Add your first note, call or meeting above.
                    </p>
                  </div>
                ) : (
                  <div className="lead-timeline">
                    {activities.map((activity) => (
                      <div
                        className="timeline-item"
                        key={activity.id}
                      >
                        <div className="timeline-marker">
                          <Clock size={16} />
                        </div>

                        <div className="timeline-content">
                          <div className="timeline-top">
                            <div>
                              <span className="activity-type">
                                {activity.type.replace("_", " ")}
                              </span>

                              <h4>{activity.subject}</h4>
                            </div>

                            <span className="activity-date">
                              {formatDateTime(activity.activity_at)}
                            </span>
                          </div>

                          {activity.description && (
                            <p className="timeline-description">
                              {activity.description}
                            </p>
                          )}

                          <div className="timeline-creator">
                            <User size={13} />
                            Added by: {activity.creator?.name || "Unknown"}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </>
          )}

          {/* FOOTER */}
          <footer className="dashboard-footer">
            © 2026 SmartCRM AI
            <span>
              Built for smarter customer relationships.
            </span>
          </footer>
        </div>
      </main>

      {/* PAGE STYLES */}
      <style>{`
        .lead-breadcrumb {
          color: #8b8fa3;
          font-size: 13px;
          margin: 0 0 7px;
        }

        .lead-summary-panel,
        .lead-details-panel,
        .lead-activity-panel,
        .lead-timeline-panel {
          padding: 24px;
          margin-bottom: 22px;
        }

        .lead-summary {
          display: flex;
          align-items: center;
          gap: 18px;
          flex-wrap: wrap;
        }

        .lead-summary-avatar {
          width: 65px;
          height: 65px;
          border-radius: 16px;
          background: #ede9fe;
          color: #635bdb;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 25px;
          font-weight: 700;
        }

        .lead-summary-info {
          flex: 1;
          min-width: 220px;
        }

        .lead-summary-info h2 {
          margin: 0 0 5px;
          font-size: 21px;
          color: #20243a;
        }

        .lead-summary-info > p {
          margin: 0 0 10px;
          color: #777c91;
          font-size: 14px;
        }

        .lead-summary-meta {
          display: flex;
          flex-wrap: wrap;
          gap: 16px;
          color: #777c91;
          font-size: 12px;
        }

        .lead-summary-meta span {
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .lead-details-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 22px;
          margin-top: 22px;
        }

        .lead-detail-item {
          display: flex;
          align-items: center;
          gap: 12px;
          min-width: 0;
        }

        .lead-detail-icon {
          width: 40px;
          height: 40px;
          border-radius: 10px;
          background: #f1efff;
          color: #635bdb;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .lead-detail-item > div:last-child {
          min-width: 0;
        }

        .lead-detail-item small {
          display: block;
          color: #8b8fa3;
          font-size: 12px;
          margin-bottom: 5px;
        }

        .lead-detail-item strong {
          display: block;
          color: #292d42;
          font-size: 13px;
          overflow-wrap: anywhere;
        }

        .lead-notes-box {
          margin-top: 25px;
          padding: 17px;
          background: #f8f8fc;
          border-radius: 10px;
        }

        .lead-notes-title {
          display: flex;
          align-items: center;
          gap: 8px;
          color: #4c4f65;
          font-size: 14px;
        }

        .lead-notes-title svg {
          color: #635bdb;
        }

        .lead-notes-box p {
          margin: 10px 0 0;
          color: #686d81;
          font-size: 13px;
          line-height: 1.7;
          white-space: pre-wrap;
        }

        .lead-created-info {
          display: flex;
          align-items: center;
          gap: 7px;
          margin-top: 17px;
          color: #85899b;
          font-size: 12px;
        }

        .lead-activity-form-grid {
          display: grid;
          grid-template-columns: 1fr 2fr;
          gap: 18px;
        }

        .lead-activity-panel .form-group {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .lead-activity-panel label {
          font-size: 13px;
          font-weight: 600;
          color: #555a70;
        }

        .lead-activity-panel input,
        .lead-activity-panel select,
        .lead-activity-panel textarea {
          width: 100%;
          box-sizing: border-box;
          padding: 12px 13px;
          border: 1px solid #e1e3ed;
          border-radius: 8px;
          background: #fff;
          color: #292d42;
          font: inherit;
          font-size: 13px;
          outline: none;
        }

        .lead-activity-panel input:focus,
        .lead-activity-panel select:focus,
        .lead-activity-panel textarea:focus {
          border-color: #8178e8;
          box-shadow: 0 0 0 3px rgba(99, 91, 219, 0.08);
        }

        .lead-activity-description {
          margin-top: 18px;
          margin-bottom: 18px;
        }

        .lead-activity-panel textarea {
          resize: vertical;
        }

        .lead-activity-panel .submit-btn {
          display: inline-flex;
          align-items: center;
          gap: 8px;
        }

        .activity-count {
          color: #635bdb;
          background: #f0efff;
          padding: 7px 12px;
          border-radius: 20px;
          font-size: 12px;
          font-weight: 600;
        }

        .lead-timeline {
          margin-top: 25px;
        }

        .timeline-item {
          display: flex;
          gap: 15px;
          position: relative;
          padding-bottom: 25px;
        }

        .timeline-item:not(:last-child)::before {
          content: "";
          position: absolute;
          left: 17px;
          top: 38px;
          bottom: 0;
          width: 2px;
          background: #e9e7fa;
        }

        .timeline-marker {
          width: 36px;
          height: 36px;
          border-radius: 50%;
          background: #f0efff;
          color: #635bdb;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          z-index: 1;
        }

        .timeline-content {
          flex: 1;
          min-width: 0;
          padding: 3px 0;
        }

        .timeline-top {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 12px;
          flex-wrap: wrap;
        }

        .activity-type {
          display: inline-block;
          color: #635bdb;
          background: #f0efff;
          border-radius: 5px;
          padding: 4px 8px;
          font-size: 10px;
          font-weight: 700;
          text-transform: uppercase;
          margin-bottom: 7px;
        }

        .timeline-top h4 {
          margin: 0;
          color: #292d42;
          font-size: 14px;
        }

        .activity-date {
          color: #9296a8;
          font-size: 11px;
        }

        .timeline-description {
          color: #73788b;
          font-size: 13px;
          line-height: 1.7;
          margin: 10px 0;
          white-space: pre-wrap;
        }

        .timeline-creator {
          display: flex;
          align-items: center;
          gap: 5px;
          color: #9296a8;
          font-size: 11px;
        }

        .lead-empty-activities {
          text-align: center;
          padding: 35px 15px;
          color: #9296a8;
        }

        .lead-empty-activities svg {
          color: #a6a1e8;
        }

        .lead-empty-activities h3 {
          color: #45495e;
          font-size: 15px;
          margin: 12px 0 5px;
        }

        .lead-empty-activities p {
          font-size: 13px;
          margin: 0;
        }

        .lead-alert {
          padding: 12px 15px;
          border-radius: 8px;
          font-size: 13px;
          margin-bottom: 18px;
        }

        .lead-alert.error-message {
          background: #fff0f0;
          color: #b42318;
        }

        .lead-alert.success-message {
          background: #eaf8ef;
          color: #187443;
        }

        @media (max-width: 900px) {
          .lead-details-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 600px) {
          .lead-summary-panel,
          .lead-details-panel,
          .lead-activity-panel,
          .lead-timeline-panel {
            padding: 16px;
          }

          .lead-details-grid {
            grid-template-columns: 1fr;
            gap: 18px;
          }

          .lead-activity-form-grid {
            grid-template-columns: 1fr;
          }

          .lead-summary {
            align-items: flex-start;
          }

          .lead-summary-meta {
            flex-direction: column;
            gap: 7px;
          }

          .timeline-top {
            flex-direction: column;
          }

          .activity-date {
            margin-bottom: 5px;
          }
        }
      `}</style>
    </div>
  );
}

export default LeadDetails;
