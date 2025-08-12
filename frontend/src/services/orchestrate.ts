import axios from 'axios';

export interface OrchestrateParams {
  baseUrl: string;
  username: string;
  password: string;
}

export async function orchestrateJamfApi(params: OrchestrateParams) {
  const res = await axios.post('/api/orchestrate', params);
  if (!res.data?.success) throw new Error(res.data?.error || 'Orchestration failed');
  return res.data.configuration;
}
