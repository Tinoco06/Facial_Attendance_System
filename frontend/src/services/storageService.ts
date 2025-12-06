/**
 * Servicio centralizado para manejo de localStorage
 * Abstrae el acceso directo a localStorage y maneja errores de parsing
 */

class StorageService {
  private readonly TOKEN_KEY = 'token';
  private readonly USER_KEY = 'usuario';

  /**
   * Guarda el token de autenticacion en localStorage
   * @param token - Token JWT
   */
  setToken(token: string): void {
    localStorage.setItem(this.TOKEN_KEY, token);
  }

  /**
   * Obtiene el token de autenticacion
   * @returns Token o null si no existe
   */
  getToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  /**
   * Guarda los datos del usuario en localStorage
   * @param usuario - Objeto con datos del usuario
   */
  setUser(usuario: any): void {
    localStorage.setItem(this.USER_KEY, JSON.stringify(usuario));
  }

  /**
   * Obtiene los datos del usuario desde localStorage
   * @returns Objeto usuario o null si no existe o hay error de parsing
   */
  getUser(): any | null {
    try {
      const userData = localStorage.getItem(this.USER_KEY);
      return userData ? JSON.parse(userData) : null;
    } catch (error) {
      console.error('Error parsing user data from localStorage:', error);
      return null;
    }
  }

  /**
   * Limpia los datos de autenticacion (token y usuario)
   */
  clearAuth(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);
  }

  /**
   * Limpia completamente el localStorage
   */
  clearAll(): void {
    localStorage.clear();
  }

  /**
   * Verifica si existe una sesion activa
   * @returns true si hay token y usuario, false en caso contrario
   */
  hasActiveSession(): boolean {
    return !!this.getToken() && !!this.getUser();
  }

  /**
   * Obtiene el rol del usuario actual
   * @returns Rol del usuario o null si no hay sesion
   */
  getUserRole(): string | null {
    const user = this.getUser();
    return user?.rol || null;
  }

  /**
   * Verifica si el usuario actual es administrador
   * @returns true si es administrador, false en caso contrario
   */
  isAdmin(): boolean {
    return this.getUserRole() === 'Administrador';
  }
}

export const storageService = new StorageService();
