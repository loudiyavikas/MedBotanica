import AsyncStorage from '@react-native-async-storage/async-storage';
import { BASE_URL } from '../config/api';

const TOKEN_KEY = 'token';

export type PlantInfo = {
  is_plant: boolean;
  common_name: string | null;
  species: string | null;
  family: string | null;
  region: string | null;
  medicinal_uses: string[];
  herbal_uses: string[];
  ayurvedic_uses: string[];
  confidence: 'high' | 'medium' | 'low';
};

export type PredictionResult = {
  identified: boolean;
  plant: PlantInfo;
  dataset_match: { captions: string[]; source_urls: string[] } | null;
  model: string;
};

export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

async function request<T>(path: string, init: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, init);
  } catch {
    throw new ApiError(
      `Can't reach the MedBotanica server at ${BASE_URL}. Check that it is running and that your phone is on the same Wi-Fi.`,
      0,
    );
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = typeof data.detail === 'string' ? data.detail : 'Please check the details you entered.';
    throw new ApiError(detail, response.status);
  }
  return data as T;
}

export const getToken = () => AsyncStorage.getItem(TOKEN_KEY);
export const clearToken = () => AsyncStorage.removeItem(TOKEN_KEY);

export async function login(email: string, password: string) {
  const data = await request<{ access_token: string }>('/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  await AsyncStorage.setItem(TOKEN_KEY, data.access_token);
}

export async function register(name: string, email: string, password: string) {
  await request('/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, password }),
  });
  await login(email, password);
}

export async function identifyPlant(image: { uri: string; type?: string; fileName?: string }) {
  const token = await getToken();
  if (!token) {
    throw new ApiError('Please sign in again.', 401);
  }
  const form = new FormData();
  form.append('file', {
    uri: image.uri,
    name: image.fileName ?? 'leaf.jpg',
    type: image.type ?? 'image/jpeg',
  } as any);

  // No Content-Type header: fetch sets multipart/form-data with the boundary itself.
  const data = await request<{ result: PredictionResult }>('/predict/', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });
  return data.result;
}
