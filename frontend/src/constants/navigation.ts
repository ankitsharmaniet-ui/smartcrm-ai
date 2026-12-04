import {
  LayoutDashboard,
  Users,
  UserRound,
  CheckSquare,
  BarChart3,
} from "lucide-react";

export const menuItems = [
  { label: "Dashboard", icon: LayoutDashboard, path: "/dashboard" },
  { label: "Leads", icon: Users, path: "/leads" },
  { label: "Customers", icon: UserRound, path: "/customers" },
  { label: "Contacts", icon: Users, path: "/contacts" },
  { label: "Tasks", icon: CheckSquare, path: "/tasks" },
  { label: "Reports", icon: BarChart3, path: "/reports" },
];