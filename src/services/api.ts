import axios from "axios";
import { GatewayError, installGatewayInterceptor } from "./gatewayError";
import type {
  CreateApiKeyDto,
  CreateCustomFieldDefinitionDto,
  CreateCustomFieldValueDto,
  CreateProjectDto,
  CreateProjectGroupDto,
  CreateTaskDto,
  DeleteCompletedTasksResponseDto,
  GetApiKeyDto,
  GetCustomFieldDefinitionDto,
  GetProjectGroupDto,
  GetProjectsDto,
  GetTasksDto,
  GetTasksWithCustomFieldsDto,
  GoogleAuthUrlResponseDto,
  GoogleCalendarStatusDto,
  HealthResponseDto,
  ReorderProjectGroupsDto,
  ResponseModelDto,
} from "../types/apiTypes";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5030/api';

let auth0Client: any | null = null;

export const setAuth0Client = (client: any) => {
  auth0Client = client;
};

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
});


// Retorna config do axios ou rejeita a promise
// Se auth0Client existe → adiciona Authorization header
// Se não existe → retorna config como está
api.interceptors.request.use(async (config) => {
    if (auth0Client) {
      try {
        const token = await auth0Client.getAccessTokenSilently({
          audience: import.meta.env.VITE_API_AUTH0_AUDIENCE, // defina no .env
        });
        config.headers = config.headers || {};
        // Axios v1 headers podem ser um objeto especial; usar indexer:
        (config.headers as any).Authorization = `Bearer ${token}`;
      } catch (error: any) {
        console.error('Failed to get access token:', error);
        const errorMessage = error?.message || error?.error_description || '';
        if (errorMessage.includes('Missing Refresh Token') || errorMessage.includes('Login required')) {
          console.warn('Authentication issue detected. Forcing logout.');
          auth0Client?.logout?.({ logoutParams: { returnTo: window.location.origin } });
        }
        return Promise.reject(new GatewayError({ status: null, isAuthFailure: true, serverMessage: errorMessage, cause: error }));
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Toda falha (HTTP com erro, `status: false` no envelope, rede) vira GatewayError.
// Em 401 faz logout do usuário.
installGatewayInterceptor(api, {
  onAuthFailure: () => {
    auth0Client?.logout?.({ logoutParams: { returnTo: window.location.origin } });
  },
});

// Public API instance — no auth interceptor.
// Used for endpoints that don't require authentication (e.g. /health).
const publicApi = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
});
installGatewayInterceptor(publicApi);

export const healthApi = {
  getHealth: async () => {
    const response = await publicApi.get<HealthResponseDto>('/health');
    return response.data;
  }
}


export const customFieldDefinitionsApi = {
  create: async (data: CreateCustomFieldDefinitionDto) => {
    const response = await api.post<ResponseModelDto<unknown>>('/CustomFieldDefinitions', data);
    return response.data;
  },
  getAll: async () => {
    const response = await api.get<ResponseModelDto<GetCustomFieldDefinitionDto[]>>('/CustomFieldDefinitions');
    return response.data;
  },
  update: async (customFieldDefinitionId: string, data: CreateCustomFieldDefinitionDto) => {
    const response = await api.put<ResponseModelDto<unknown>>(`/CustomFieldDefinitions/${customFieldDefinitionId}`, data);
    return response.data;
  },
  remove: async (customFieldDefinitionId: string) => {
    const response = await api.delete<ResponseModelDto<unknown>>(`/CustomFieldDefinitions/${customFieldDefinitionId}`);
    return response.data;
  },
};

export const customFieldValuesApi = {
  create: async (data: CreateCustomFieldValueDto, projectId?: string) => {
    const response = await api.post<ResponseModelDto<unknown>>(
      '/CustomFieldValues',
      data,
      { params: { projectId } },
    );
    return response.data;
  },
  update: async (data: CreateCustomFieldValueDto, projectId?: string) => {
    const response = await api.put<ResponseModelDto<unknown>>(
      '/CustomFieldValues',
      data,
      { params: { projectId } },
    );
    return response.data;
  },
  remove: async (customFieldValueId: string, projectId?: string) => {
    const response = await api.delete<ResponseModelDto<unknown>>(`/CustomFieldValues/${customFieldValueId}`, {
      params: { projectId },
    });
    return response.data;
  },
};

export const projectGroupsApi = {
  create: async (data: CreateProjectGroupDto) => {
    const response = await api.post<ResponseModelDto<GetProjectGroupDto>>('/project-groups', data);
    return response.data;
  },
  getAll: async () => {
    const response = await api.get<ResponseModelDto<GetProjectGroupDto[]>>('/project-groups');
    return response.data;
  },
  update: async (groupId: string, data: CreateProjectGroupDto) => {
    const response = await api.put<ResponseModelDto<GetProjectGroupDto>>(`/project-groups/${groupId}`, data);
    return response.data;
  },
  remove: async (groupId: string) => {
    const response = await api.delete<ResponseModelDto<unknown>>(`/project-groups/${groupId}`);
    return response.data;
  },
  reorder: async (data: ReorderProjectGroupsDto) => {
    const response = await api.put<ResponseModelDto<unknown>>('/project-groups/reorder', data);
    return response.data;
  },
};

export const projectsApi = {
  create: async (data: CreateProjectDto) => {
    const response = await api.post<ResponseModelDto<unknown>>('/Projects', data);
    return response.data;
  },
  getAll: async (options?: { archived?: boolean }) => {
    const response = await api.get<ResponseModelDto<GetProjectsDto[]>>('/Projects', {
      params: options?.archived !== undefined ? { archived: options.archived } : undefined,
    });
    return response.data;
  },
  update: async (projectId: string, data: CreateProjectDto) => {
    const response = await api.put<ResponseModelDto<unknown>>(`/Projects/${projectId}`, data);
    return response.data;
  },
  archive: async (projectId: string) => {
    const response = await api.patch<ResponseModelDto<unknown>>(`/Projects/${projectId}/archive`);
    return response.data;
  },
  unarchive: async (projectId: string) => {
    const response = await api.patch<ResponseModelDto<unknown>>(`/Projects/${projectId}/unarchive`);
    return response.data;
  },
  remove: async (projectId: string, options?: { deleteTasks?: boolean }) => {
    const response = await api.delete<ResponseModelDto<unknown>>(`/Projects/${projectId}`, {
      params: options?.deleteTasks !== undefined ? { deleteTasks: options.deleteTasks } : undefined,
    });
    return response.data;
  },
};

export const projectsCustomFieldDefinitionsApi = {
  assign: async (projectId?: string, customFieldDefinitionId?: string) => {
    const response = await api.post<ResponseModelDto<unknown>>(
      '/ProjectsCustomFieldDefinitions/assign',
      undefined,
      { params: { projectId, customFieldDefinitionId } }
    );
    return response.data;
  },
  getByProject: async (projectId: string) => {
    const response = await api.get<ResponseModelDto<GetCustomFieldDefinitionDto[]>>(
      `/ProjectsCustomFieldDefinitions/project/${projectId}/custom-field-definitions`
    );
    return response.data;
  },
  unassign: async (projectId?: string, customFieldDefinitionId?: string) => {
    const response = await api.delete<ResponseModelDto<unknown>>(
      '/ProjectsCustomFieldDefinitions/unassign',
      { params: { projectId, customFieldDefinitionId } }
    );
    return response.data;
  },
};

export const projectsTasksApi = {
  assign: async (projectId?: string, taskId?: string) => {
    const response = await api.post<ResponseModelDto<unknown>>(
      '/ProjectsTasks/assign',
      undefined,
      { params: { projectId, taskId } }
    );
    return response.data;
  },
  getByProject: async (projectId: string) => {
    const response = await api.get<ResponseModelDto<GetTasksDto[]>>(
      `/ProjectsTasks/project/${projectId}/tasks`
    );
    return response.data;
  },
  getWithCustomFieldsByProject: async (projectId: string) => {
    const response = await api.get<ResponseModelDto<GetTasksWithCustomFieldsDto[]>>(
      `/ProjectsTasks/project/${projectId}/tasks-with-custom-fields`
    );
    return response.data;
  },
  unassign: async (projectId?: string, taskId?: string) => {
    const response = await api.delete<ResponseModelDto<unknown>>(
      '/ProjectsTasks/unassign',
      { params: { projectId, taskId } }
    );
    return response.data;
  },
};

export const tasksApi = {
  create: async (data: CreateTaskDto) => {
    const response = await api.post<ResponseModelDto<GetTasksDto>>('/Tasks', data);
    return response.data;
  },
  getAll: async () => {
    const response = await api.get<ResponseModelDto<GetTasksDto[]>>('/Tasks');
    return response.data;
  },
  getAllWithUniversalCustomFields: async () => {
    const response = await api.get<ResponseModelDto<GetTasksWithCustomFieldsDto[]>>('/Tasks/with-universal-custom-fields');
    return response.data;
  },
  update: async (taskId: string, data: CreateTaskDto) => {
    const response = await api.put<ResponseModelDto<unknown>>(`/Tasks/${taskId}`, data);
    return response.data;
  },
  remove: async (taskId: string, cascade?: boolean) => {
    const response = await api.delete<ResponseModelDto<unknown>>(`/Tasks/${taskId}`, {
      params: cascade !== undefined ? { cascade } : undefined,
    });
    return response.data;
  },
  deleteCompleted: async (projectId?: string) => {
    const response = await api.delete<ResponseModelDto<DeleteCompletedTasksResponseDto>>('/Tasks/completed', {
      params: projectId ? { projectId } : undefined,
    });
    return response.data;
  },
};

export const apiKeysApi = {
  create: async (data: CreateApiKeyDto) => {
    const response = await api.post<ResponseModelDto<GetApiKeyDto>>('/ApiKeys', data);
    return response.data;
  },
  getAll: async () => {
    const response = await api.get<ResponseModelDto<GetApiKeyDto[]>>('/ApiKeys');
    return response.data;
  },
  update: async (keyId: string, data: CreateApiKeyDto) => {
    const response = await api.put<ResponseModelDto<GetApiKeyDto>>(`/ApiKeys/${keyId}`, data);
    return response.data;
  },
  remove: async (keyId: string) => {
    const response = await api.delete<ResponseModelDto<boolean>>(`/ApiKeys/${keyId}`);
    return response.data;
  },
};

export const googleCalendarApi = {
  getStatus: async () => {
    const response = await api.get<ResponseModelDto<GoogleCalendarStatusDto>>(
      '/Integrations/GoogleCalendar/status'
    );
    return response.data;
  },
  getAuthUrl: async () => {
    const response = await api.get<ResponseModelDto<GoogleAuthUrlResponseDto>>(
      '/Integrations/GoogleCalendar/auth-url'
    );
    return response.data;
  },
  handleCallback: async (params: { code?: string; state?: string; error?: string }) => {
    const response = await api.get<ResponseModelDto<unknown>>(
      '/Integrations/GoogleCalendar/callback',
      { params }
    );
    return response.data;
  },
  disconnect: async () => {
    const response = await api.delete<ResponseModelDto<boolean>>(
      '/Integrations/GoogleCalendar'
    );
    return response.data;
  },
};

export const usersApi = {
  deleteMe: async () => {
    const response = await api.delete<ResponseModelDto<boolean>>('/Users/me');
    return response.data;
  },
};

export default api;

// ---- OAuth do conector MCP (consentimento e apps conectados) ----
export interface OAuthAuthorizeParams {
  responseType: string | null;
  clientId: string | null;
  redirectUri: string | null;
  codeChallenge: string | null;
  codeChallengeMethod: string | null;
  state: string | null;
  scope: string | null;
  resource: string | null;
}

export interface OAuthPreviewDto {
  clientName: string;
  redirectHost: string;
  scope: string;
}

export interface OAuthConnectionDto {
  clientId: string;
  clientName: string;
  connectedAt: string;
}

export const oauthApi = {
  preview: async (params: OAuthAuthorizeParams) => {
    const response = await api.post<OAuthPreviewDto>('/oauth/authorize/preview', params);
    return response.data;
  },
  decide: async (params: OAuthAuthorizeParams, approve: boolean) => {
    const response = await api.post<{ redirectUrl: string }>('/oauth/authorize/decision', { ...params, approve });
    return response.data;
  },
  connections: async () => {
    const response = await api.get<OAuthConnectionDto[]>('/oauth/connections');
    return response.data;
  },
  revokeConnection: async (clientId: string) => {
    await api.delete(`/oauth/connections/${encodeURIComponent(clientId)}`);
  },
};
