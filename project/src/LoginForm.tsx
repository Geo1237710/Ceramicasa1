import React, { useState } from 'react';
import { Eye, EyeOff, LogIn, User, Lock } from 'lucide-react';
import { signIn, getCurrentUser } from './lib/auth';

interface LoginFormProps {
  onLoginSuccess: (user: any) => void;
}

const LoginForm: React.FC<LoginFormProps> = ({ onLoginSuccess }) => {
  const [formData, setFormData] = useState({
    email: 'admin@ceramicasa.com',
    password: '1'
  });
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      console.log('Intentando iniciar sesión con:', formData.email);
      await signIn(formData.email, formData.password);
      console.log('Login exitoso, obteniendo perfil de usuario...');

      const userProfile = await getCurrentUser();
      if (!userProfile) {
        throw new Error('No se pudo obtener el perfil del usuario');
      }

      console.log('Perfil de usuario obtenido:', userProfile);
      onLoginSuccess(userProfile);
    } catch (error) {
      console.error('Error de login:', error);
      const errorMessage = error instanceof Error ? error.message : 'Error desconocido';
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };


  return (
    <div className="relative bg-white overflow-hidden">
      {/* Elementos geométricos decorativos */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {/* Círculo superior derecho */}
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-gradient-to-br from-red-50 to-red-100 rounded-full opacity-60"></div>
        
        {/* Círculo inferior izquierdo */}
        <div className="absolute -bottom-16 -left-16 w-32 h-32 bg-gradient-to-tr from-neutral-50 to-neutral-100 rounded-full opacity-80"></div>
        
        {/* Líneas decorativas */}
        <div className="absolute top-1/4 right-8 w-16 h-px bg-gradient-to-r from-transparent via-red-200 to-transparent"></div>
        <div className="absolute bottom-1/3 left-8 w-12 h-px bg-gradient-to-r from-transparent via-neutral-200 to-transparent"></div>
        
        {/* Puntos decorativos */}
        <div className="absolute top-1/3 left-12 w-1 h-1 bg-red-300 rounded-full"></div>
        <div className="absolute top-1/2 right-16 w-1 h-1 bg-neutral-300 rounded-full"></div>
        <div className="absolute bottom-1/4 left-1/4 w-1 h-1 bg-red-200 rounded-full"></div>
      </div>

      {/* Contenido principal */}
      <div className="relative z-10 px-4 py-6 sm:px-6 sm:py-8 md:px-8 md:py-12 lg:px-12 lg:py-16">
        {/* Header centrado */}
        <div className="text-center mb-6 sm:mb-8 md:mb-12">
          {/* Logo */}
          <div className="w-12 h-12 sm:w-16 sm:h-16 md:w-20 md:h-20 bg-gradient-to-br from-red-600 to-red-700 rounded-xl sm:rounded-2xl flex items-center justify-center mx-auto mb-4 sm:mb-6 shadow-lg">
            <div className="w-6 h-6 sm:w-8 sm:h-8 md:w-10 md:h-10 border-2 sm:border-3 border-white rounded-lg sm:rounded-xl"></div>
          </div>
          
          {/* Título principal */}
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-neutral-900 mb-2 sm:mb-3" style={{ fontFamily: 'SF Pro Display, sans-serif' }}>
            Ceramicasa
          </h1>
          <p className="text-base sm:text-lg md:text-xl text-neutral-600 font-medium mb-2">
            Acceso Administrador
          </p>
          <div className="w-12 h-px bg-gradient-to-r from-transparent via-red-600 to-transparent mx-auto"></div>
        </div>

        {/* Contenedor del formulario */}
        <div className="max-w-xs sm:max-w-sm mx-auto">
          {/* Mensaje de error */}
          {error && (
            <div className="mb-6 sm:mb-8 p-3 sm:p-4 bg-red-50 border border-red-200 rounded-lg sm:rounded-xl">
              <p className="text-red-700 text-xs sm:text-sm font-medium text-center">{error}</p>
            </div>
          )}

          {/* Formulario */}
          <form onSubmit={handleSubmit} className="space-y-6 sm:space-y-8">
            {/* Campo de email */}
            <div className="space-y-1 sm:space-y-2">
              <label className="block text-xs sm:text-sm font-semibold text-neutral-700">
                Correo electrónico
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 sm:pl-4 flex items-center pointer-events-none">
                  <User className="h-4 w-4 sm:h-5 sm:w-5 text-neutral-400" />
                </div>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                  className="w-full pl-10 pr-3 py-3 sm:pl-12 sm:pr-4 sm:py-4 bg-white border border-neutral-200 rounded-lg sm:rounded-xl focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-all duration-200 placeholder-neutral-400 text-neutral-900 font-medium text-sm sm:text-base"
                  placeholder="Ingresa tu correo electrónico"
                  required
                />
              </div>
            </div>

            {/* Campo de contraseña */}
            <div className="space-y-1 sm:space-y-2">
              <label className="block text-xs sm:text-sm font-semibold text-neutral-700">
                Contraseña
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 sm:pl-4 flex items-center pointer-events-none">
                  <Lock className="h-4 w-4 sm:h-5 sm:w-5 text-neutral-400" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={formData.password}
                  onChange={(e) => setFormData(prev => ({ ...prev, password: e.target.value }))}
                  className="w-full pl-10 pr-10 py-3 sm:pl-12 sm:pr-12 sm:py-4 bg-white border border-neutral-200 rounded-lg sm:rounded-xl focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-all duration-200 placeholder-neutral-400 text-neutral-900 font-medium text-sm sm:text-base"
                  placeholder="Ingresa tu contraseña"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 sm:pr-4 flex items-center text-neutral-400 hover:text-neutral-600 transition-colors"
                >
                  {showPassword ? <EyeOff className="h-4 w-4 sm:h-5 sm:w-5" /> : <Eye className="h-4 w-4 sm:h-5 sm:w-5" />}
                </button>
              </div>
            </div>

            {/* Botón de envío */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex items-center justify-center space-x-2 sm:space-x-3 px-4 py-3 sm:px-6 sm:py-4 bg-red-600 text-white font-semibold rounded-lg sm:rounded-xl hover:bg-red-700 focus:ring-2 focus:ring-red-500/20 focus:ring-offset-2 transition-all duration-200 shadow-lg hover:shadow-xl disabled:bg-neutral-300 disabled:cursor-not-allowed disabled:shadow-none text-sm sm:text-base"
            >
              {isLoading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 sm:h-5 sm:w-5 border-b-2 border-white"></div>
                  <span>Iniciando sesión...</span>
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4 sm:w-5 sm:h-5" />
                  <span>Acceder al Panel</span>
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default LoginForm;