import { useState, useEffect, useCallback } from 'react';
import apiClient from '../api/client';

export function useAuth() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const refresh = useCallback(async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return null;
    }

    try {
      const response = await apiClient.get('/api/users/profile');
      setUser(response.data);
      setError(null);
      return response.data;
    } catch {
      localStorage.removeItem('token');
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const login = async (email, password) => {
    setSubmitting(true);
    setError(null);
    try {
      const response = await apiClient.post('/api/users/login', { email, password });
      localStorage.setItem('token', response.data.token);
      setUser(response.data.user);
      return response.data.user;
    } catch (err) {
      const message = err.response?.data?.error || 'Authentication failed';
      setError(message);
      throw err;
    } finally {
      setSubmitting(false);
    }
  };

  const register = async ({ name, email, password }) => {
    setSubmitting(true);
    setError(null);
    try {
      await apiClient.post('/api/users/register', { name, email, password });
      const response = await apiClient.post('/api/users/login', { email, password });
      localStorage.setItem('token', response.data.token);
      setUser(response.data.user);
      return response.data.user;
    } catch (err) {
      const message = err.response?.data?.error || 'Registration failed';
      setError(message);
      throw err;
    } finally {
      setSubmitting(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
    setError(null);
  };

  return { user, loading, submitting, error, login, register, logout, refresh };
}
