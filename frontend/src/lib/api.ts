
const API_URL = '/api';

export interface AuthResponse {
  status: boolean;
  message: string;
  user: {
    id: number;
    name: string;
    email: string;
  };
  token: string;
}

async function apiRequest<T>(
  endpoint: string,
  data: Record<string, string>
): Promise<T> {
  const response = await fetch(`${API_URL}${endpoint}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(data),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(
      result.message || 'Something went wrong'
    );
  }

  return result as T;
}

export const registerUser = (data: {
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
}) => {
  return apiRequest<AuthResponse>('/register', data);
};

export const loginUser = (data: {
  email: string;
  password: string;
}) => {
  return apiRequest<AuthResponse>('/login', data);
};


export const logoutUser = async (token: string) => {
  const response = await fetch(`${API_URL}/logout`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Logout failed");
  }

  return result;
};

export interface CurrentUserResponse {
  status: boolean;
  user: {
    id: number;
    name: string;
    email: string;
  };
}

export const getCurrentUser = async (token: string) => {
  const response = await fetch(`${API_URL}/me`, {
    method: "GET",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Unable to fetch current user");
  }

  return result as CurrentUserResponse;
};


export interface DashboardResponse {
  status: boolean;
  message: string;
  data: {
    total_leads: number;
    total_customers: number;
    open_tasks: number;
    monthly_performance: {
      month: string;
      leads: number;
      customers: number;
    }[];
    upcoming_tasks: {
      id: number;
      title: string;
      due_at: string;
      priority: string;
      status: string;
      assigned_to: string | null;
    }[];
    recent_leads: {
      id: number;
      name: string;
      email: string | null;
      company: string | null;
      status: string;
      source: string | null;
    }[];
  };
}

export const getDashboardData = async (token: string) => {
  const response = await fetch(`${API_URL}/dashboard`, {
    method: "GET",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Unable to fetch dashboard data");
  }

  return result as DashboardResponse;
};

export interface Task {
  id: number;
  title: string;
  description: string | null;
  type: string;
  priority: string;
  status: string;
  due_at: string | null;
  assigned_to: number | null;
  created_by: number | null;
  created_at: string;
}

export interface TaskResponse {
  status: boolean;
  message: string;
  data: Task;
}

export interface TaskListResponse {
  status: boolean;
  message: string;
  data: {
    data: Task[];
    current_page: number;
    last_page: number;
    total: number;
  };
}
// Get all tasks
export const getTasks = async (token: string) => {
  const response = await fetch(`${API_URL}/tasks`, {
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Unable to fetch tasks");
  }

  return result as TaskListResponse;
};

// Create task
export const createTask = async (
  token: string,
  data: {
    title: string;
    description?: string;
    type: string;
    priority: string;
    due_at?: string;
  }
) => {
  const response = await fetch(`${API_URL}/tasks`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Unable to create task");
  }

  return result as TaskResponse;
};

// Update task
export const updateTask = async (
  token: string,
  id: number,
  data: Partial<{
    title: string;
    description: string;
    type: string;
    priority: string;
    status: string;
    due_at: string;
  }>
) => {
  const response = await fetch(`${API_URL}/tasks/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Unable to update task");
  }

  return result as TaskResponse;
};

// Delete task
export const deleteTask = async (token: string, id: number) => {
  const response = await fetch(`${API_URL}/tasks/${id}`, {
    method: "DELETE",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Unable to delete task");
  }

  return result;
};



// ===============================
// LEAD MANAGEMENT APIs
// ===============================

export interface Lead {
  id: number;
  organization_id: number;
  assigned_to: number | null;
  first_name: string;
  last_name: string | null;
  company: string | null;
  email: string | null;
  phone: string | null;
  job_title: string | null;
  source: string | null;
  status: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
  assigned_user?: {
    id: number;
    name: string;
    email: string;
  } | null;
}

export interface LeadResponse {
  status: boolean;
  message: string;
  data: Lead;
}

export interface LeadListResponse {
  status: boolean;
  message: string;
  data: {
    data: Lead[];
    current_page: number;
    last_page: number;
    total: number;
  };
}

export interface LeadInput {
  first_name: string;
  last_name?: string;
  company?: string;
  email?: string;
  phone?: string;
  job_title?: string;
  source?: string;
  status?: string;
  notes?: string;
  assigned_to?: number | null;
}

// Get all leads with optional filters
export const getLeads = async (
  token: string,
  filters?: {
    search?: string;
    status?: string;
    source?: string;
    assigned_to?: number;
    page?: number;
  }
) => {
  const params = new URLSearchParams();

  Object.entries(filters || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== "") {
      params.append(key, String(value));
    }
  });

  const query = params.toString();
  const url = `${API_URL}/leads${query ? `?${query}` : ""}`;

  const response = await fetch(url, {
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Unable to fetch leads");
  }

  return result as LeadListResponse;
};

// Create lead
export const createLead = async (
  token: string,
  data: LeadInput
) => {
  const response = await fetch(`${API_URL}/leads`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Unable to create lead");
  }

  return result as LeadResponse;
};

// Update lead
export const updateLead = async (
  token: string,
  id: number,
  data: Partial<LeadInput>
) => {
  const response = await fetch(`${API_URL}/leads/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Unable to update lead");
  }

  return result as LeadResponse;
};

// Delete lead
export const deleteLead = async (
  token: string,
  id: number
) => {
  const response = await fetch(`${API_URL}/leads/${id}`, {
    method: "DELETE",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Unable to delete lead");
  }

  return result;
};

export interface TeamUser {
  id: number;
  name: string;
  email: string;
  role: "owner" | "admin" | "manager" | "sales_rep";
}

export async function getUsers(token: string): Promise<{
  status: boolean;
  data: TeamUser[];
}> {
  const response = await fetch(`${API_URL}/users`, {
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Unable to load team members.");
  }

  return result;
}

export interface TeamUserResponse {
  status: boolean;
  message: string;
  data: TeamUser;
}

export interface TeamUsersResponse {
  status: boolean;
  data: TeamUser[];
}

export async function createUser(
  token: string,
  data: {
    name: string;
    email: string;
    password: string;
    role: string;
  }
): Promise<TeamUserResponse> {
  const response = await fetch(`${API_URL}/users`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Unable to create team member.");
  }

  return result;
}

export async function updateUser(
  token: string,
  id: number,
  data: {
    name: string;
    email: string;
    role: string;
    password?: string;
  }
): Promise<TeamUserResponse> {
  const response = await fetch(`${API_URL}/users/${id}`, {
    method: "PUT",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Unable to update team member.");
  }

  return result;
}

export async function deleteUser(
  token: string,
  id: number
): Promise<{ status: boolean; message: string }> {
  const response = await fetch(`${API_URL}/users/${id}`, {
    method: "DELETE",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Unable to delete team member.");
  }

  return result;
}
// ===============================
// LEAD DETAILS & ACTIVITY APIs
// ===============================

// Get single lead details
export const getLeadById = async (token: string, id: number) => {
  const response = await fetch(`${API_URL}/leads/${id}`, {
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Unable to fetch lead details");
  }

  return result as LeadResponse;
};

// Activity interface
export interface LeadActivity {
  id: number;
  organization_id: number;
  created_by: number | null;
  lead_id: number;
  type: "note" | "call" | "meeting" | "follow_up" | "email";
  subject: string;
  description: string | null;
  activity_at: string;
  created_at: string;
  creator?: {
    id: number;
    name: string;
  } | null;
}

// Activity list response
export interface ActivityListResponse {
  status: boolean;
  message: string;
  data: {
    data: LeadActivity[];
    current_page: number;
    last_page: number;
    total: number;
  };
}

// Activity create response
export interface ActivityResponse {
  status: boolean;
  message: string;
  data: LeadActivity;
}

// Get lead activity history
export const getLeadActivities = async (
  token: string,
  leadId: number
) => {
  const response = await fetch(
    `${API_URL}/leads/${leadId}/activities`,
    {
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
    }
  );

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Unable to fetch activities");
  }

  return result as ActivityListResponse;
};

// Add activity to lead
export const createLeadActivity = async (
  token: string,
  leadId: number,
  data: {
    type: LeadActivity["type"];
    subject: string;
    description?: string;
    activity_at?: string;
  }
) => {
  const response = await fetch(
    `${API_URL}/leads/${leadId}/activities`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    }
  );

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Unable to add activity");
  }

  return result as ActivityResponse;
};


// ===============================
// CUSTOMER MANAGEMENT APIs
// ===============================

export interface Customer {
  id: number;
  organization_id: number;
  assigned_to: number | null;
  first_name: string;
  last_name: string | null;
  company: string | null;
  email: string | null;
  phone: string | null;
  website: string | null;
  address: string | null;
  status: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
  assigned_user?: {
    id: number;
    name: string;
    email: string;
  } | null;
}

export interface CustomerInput {
  first_name: string;
  last_name?: string;
  company?: string;
  email?: string;
  phone?: string;
  website?: string;
  address?: string;
  status?: string;
  notes?: string;
  assigned_to?: number | null;
}

export interface CustomerResponse {
  status: boolean;
  message: string;
  data: Customer;
}

export interface CustomerListResponse {
  status: boolean;
  message: string;
  data: {
    data: Customer[];
    current_page: number;
    last_page: number;
    total: number;
  };
}

// Get customers with search and filters
export const getCustomers = async (
  token: string,
  filters?: {
    search?: string;
    status?: string;
    assigned_to?: number;
    page?: number;
  }
) => {
  const params = new URLSearchParams();

  Object.entries(filters || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== "") {
      params.append(key, String(value));
    }
  });

  const query = params.toString();
  const url = `${API_URL}/customers${query ? `?${query}` : ""}`;

  const response = await fetch(url, {
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Unable to fetch customers");
  }

  return result as CustomerListResponse;
};

// Get single customer
export const getCustomerById = async (
  token: string,
  id: number
) => {
  const response = await fetch(`${API_URL}/customers/${id}`, {
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Unable to fetch customer details");
  }

  return result as CustomerResponse;
};

// Create customer
export const createCustomer = async (
  token: string,
  data: CustomerInput
) => {
  const response = await fetch(`${API_URL}/customers`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Unable to create customer");
  }

  return result as CustomerResponse;
};

// Update customer
export const updateCustomer = async (
  token: string,
  id: number,
  data: Partial<CustomerInput>
) => {
  const response = await fetch(`${API_URL}/customers/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Unable to update customer");
  }

  return result as CustomerResponse;
};

// Delete customer
export const deleteCustomer = async (
  token: string,
  id: number
) => {
  const response = await fetch(`${API_URL}/customers/${id}`, {
    method: "DELETE",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Unable to delete customer");
  }

  return result;
};

export interface CustomerActivity {
  id: number;
  organization_id: number;
  customer_id: number | null;
  created_by: number | null;
  type: "note" | "call" | "meeting" | "follow_up" | "email";
  subject: string;
  description: string | null;
  activity_at: string;
  created_at: string;
  creator?: {
    id: number;
    name: string;
  } | null;
}

export interface CustomerActivityResponse {
  status: boolean;
  message: string;
  data: {
    data: CustomerActivity[];
    current_page: number;
    last_page: number;
    total: number;
  };
}

export const getCustomerActivities = async (
  token: string,
  customerId: number
) => {
  const response = await fetch(
    `${API_URL}/customers/${customerId}/activities`,
    {
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
    }
  );

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Unable to fetch customer activities");
  }

  return result as CustomerActivityResponse;
};

export const createCustomerActivity = async (
  token: string,
  customerId: number,
  data: {
    type: CustomerActivity["type"];
    subject: string;
    description?: string;
  }
) => {
  const response = await fetch(
    `${API_URL}/customers/${customerId}/activities`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    }
  );

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Unable to add customer activity");
  }

  return result;
};


// ===============================
// CONTACT MANAGEMENT APIs
// ===============================

export interface Contact {
  id: number;
  organization_id: number;
  customer_id: number;
  assigned_to: number | null;
  first_name: string;
  last_name: string | null;
  email: string | null;
  phone: string | null;
  job_title: string | null;
  department: string | null;
  is_primary: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;

  customer?: {
    id: number;
    first_name: string;
    last_name: string | null;
    company: string | null;
  } | null;

  assigned_user?: {
    id: number;
    name: string;
    email: string;
  } | null;
}

export interface ContactInput {
  customer_id: number;
  assigned_to?: number | null;
  first_name: string;
  last_name?: string;
  email?: string;
  phone?: string;
  job_title?: string;
  department?: string;
  is_primary?: boolean;
  notes?: string;
}

export interface ContactResponse {
  status: boolean;
  message: string;
  data: Contact;
}

export interface ContactListResponse {
  status: boolean;
  message: string;
  data: {
    data: Contact[];
    current_page: number;
    last_page: number;
    total: number;
  };
}

// Get contacts with filters
export const getContacts = async (
  token: string,
  filters?: {
    search?: string;
    customer_id?: number;
    assigned_to?: number;
    is_primary?: boolean;
    page?: number;
  }
) => {
  const params = new URLSearchParams();

  Object.entries(filters || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== "") {
      params.append(key, String(value));
    }
  });

  const query = params.toString();
  const url = `${API_URL}/contacts${query ? `?${query}` : ""}`;

  const response = await fetch(url, {
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Unable to fetch contacts");
  }

  return result as ContactListResponse;
};

// Get single contact
export const getContactById = async (
  token: string,
  id: number
) => {
  const response = await fetch(`${API_URL}/contacts/${id}`, {
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Unable to fetch contact");
  }

  return result as ContactResponse;
};

// Create contact
export const createContact = async (
  token: string,
  data: ContactInput
) => {
  const response = await fetch(`${API_URL}/contacts`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Unable to create contact");
  }

  return result as ContactResponse;
};

// Update contact
export const updateContact = async (
  token: string,
  id: number,
  data: Partial<ContactInput>
) => {
  const response = await fetch(`${API_URL}/contacts/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Unable to update contact");
  }

  return result as ContactResponse;
};

// Delete contact
export const deleteContact = async (
  token: string,
  id: number
) => {
  const response = await fetch(`${API_URL}/contacts/${id}`, {
    method: "DELETE",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Unable to delete contact");
  }

  return result;
};


 
// ===============================
// ACTIVITY MANAGEMENT APIs
// ===============================

export interface Activity {
  id: number;
  organization_id: number;
  created_by: number | null;
  lead_id: number | null;
  customer_id: number | null;
  contact_id: number | null;
  task_id: number | null;
  type: "note" | "call" | "meeting" | "follow_up" | "email";
  subject: string;
  description: string | null;
  activity_at: string;
  created_at: string;
  creator?: {
    id: number;
    name: string;
  } | null;
  lead?: {
    id: number;
    first_name: string;
    last_name: string | null;
    company: string | null;
  } | null;
  customer?: {
    id: number;
    first_name: string;
    last_name: string | null;
    company: string | null;
  } | null;
  contact?: {
    id: number;
    first_name: string;
    last_name: string | null;
  } | null;
  task?: {
    id: number;
    title: string;
  } | null;
}

export interface ActivityInput {
  type: Activity["type"];
  subject: string;
  description?: string;
  activity_at?: string;
  lead_id?: number | null;
  customer_id?: number | null;
  contact_id?: number | null;
  task_id?: number | null;
}

export interface AllActivityListResponse  {
  status: boolean;
  message: string;
  data: {
    data: Activity[];
    current_page: number;
    last_page: number;
    total: number;
  };
}

export interface AllActivityResponse {
  status: boolean;
  message: string;
  data: Activity;
}

// Get all activities with filters
export const getActivities = async (
  token: string,
  filters?: {
    search?: string;
    type?: string;
    from_date?: string;
    to_date?: string;
    created_by?: number;
    page?: number;
  }
) => {
  const params = new URLSearchParams();

  Object.entries(filters || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== "") {
      params.append(key, String(value));
    }
  });

  const query = params.toString();

  const response = await fetch(
    `${API_URL}/activities${query ? `?${query}` : ""}`,
    {
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
    }
  );

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Unable to fetch activities");
  }

  return result as AllActivityListResponse;
};

// Create activity
export const createActivity = async (
  token: string,
  data: ActivityInput
) => {
  const response = await fetch(`${API_URL}/activities`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Unable to create activity");
  }

  return result as AllActivityResponse;
};

// Update activity
export const updateActivity = async (
  token: string,
  id: number,
  data: Partial<ActivityInput>
) => {
  const response = await fetch(`${API_URL}/activities/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Unable to update activity");
  }

  return result as AllActivityResponse;
};

// Delete activity
export const deleteActivity = async (
  token: string,
  id: number
) => {
  const response = await fetch(`${API_URL}/activities/${id}`, {
    method: "DELETE",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Unable to delete activity");
  }

  return result;
};
