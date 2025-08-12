export interface JamfApiCollection {
  info: {
    version: string;
    title: string;
    description?: string;
  };
  endpoints: Array<{
    path: string;
    method: string;
    summary?: string;
    description?: string;
    tags?: string[];
    operationId?: string;
    parameters?: Array<{
      name: string;
      in: string;
      required?: boolean;
      schema?: any;
    }>;
    requestBody?: any;
    responses?: any;
  }>;
  categories: Record<string, string[]>;
  schemas?: any;
  components?: any;
}