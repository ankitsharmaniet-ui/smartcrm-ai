import {
  LayoutDashboard,
  Users,
  UserRound,
  CheckSquare,
  BarChart3,
  UserCog,
  Activity,
} from "lucide-react";

export const menuItems = [
  { label: "Dashboard", icon: LayoutDashboard, path: "/dashboard" },
  { label: "Leads", icon: Users, path: "/leads" },
  { label: "Customers", icon: UserRound, path: "/customers" },
  { label: "Contacts", icon: Users, path: "/contacts" },
  { label: "Activities", icon: Activity, path: "/activities" },
  { label: "Tasks", icon: CheckSquare, path: "/tasks" },
  { label: "Team", icon: UserCog, path: "/team" },
  { label: "Reports", icon: BarChart3, path: "/reports" },
];