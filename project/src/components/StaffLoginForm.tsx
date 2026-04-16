import React, { useState } from 'react';
import { Eye, EyeOff, LogIn, User, Lock } from 'lucide-react';

interface StaffLoginFormProps {
  onLoginSuccess: () => void;
}

const StaffLoginForm: React.FC<StaffLoginFormProps> = ({ onLoginSuccess }) => {
  const [formData, setFormData] = useState({
    username: '',
    password: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (formData.username === 'Admin' && formData.password === 'Tesla369@') {
      localStorage.setItem('staffAuthenticated', 'true');
      onLoginSuccess();
    } else {
      setError('Usuario o contraseña incorrectos');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-neutral-50 via-white to-red-50 flex items-center justify-center p-4">
      <div className="relative bg-white overflow-hidden rounded-2xl shadow-2xl w-full max-w-md">
        {/* Elementos geométricos decorativos */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-24 -right-24 w-48 h-48 bg-gradient-to-br from-red-50 to-red-100 rounded-full opacity-60"></div>
          <div className="absolute -bottom-16 -left-16 w-32 h-32 bg-gradient-to-tr from-neutral-50 to-neutral-100 rounded-full opacity-80"></div>
          <div className="absolute top-1/4 right-8 w-16 h-px bg-gradient-to-r from-transparent via-red-200 to-transparent"></div>
          <div className="absolute bottom-1/3 left-8 w-12 h-px bg-gradient-to-r from-transparent via-neutral-200 to-transparent"></div>
          <div className="absolute top-1/3 left-12 w-1 h-1 bg-red-300 rounded-full"></div>
          <div className="absolute top-1/2 right-16 w-1 h-1 bg-neutral-300 rounded-full"></div>
          <div className="absolute bottom-1/4 left-1/4 w-1 h-1 bg-red-200 rounded-full"></div>
        </div>

        {/* Contenido principal */}
        <div className="relative z-10 px-8 py-12">
          {/* Header centrado */}
          <div className="text-center mb-12">
            {/* Logo */}
            <div className="w-20 h-20 bg-gradient-to-br from-red-600 to-red-700 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg">
              <div className="w-10 h-10 border-3 border-white rounded-xl"></div>
            </div>

            {/* Título principal */}
            <h1 className="text-4xl font-bold text-neutral-900 mb-3" style={{ fontFamily: 'SF Pro Display, sans-serif' }}>
              Ceramicasa
            </h1>
            <p className="text-xl text-neutral-600 font-medium mb-2">
              Acceso Personal
            </p>
            <div className="w-12 h-px bg-gradient-to-r from-transparent via-red-600 to-transparent mx-auto"></div>
          </div>

          {/* Mensaje de error */}
          {error && (
            <div className="mb-8 p-4 bg-red-50 border border-red-200 rounded-xl">
              <p className="text-red-700 text-sm font-medium text-center">{error}</p>
            </div>
          )}

          {/* Formulario */}
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Campo de usuario */}
            <div className="space-y-2">
              <label className="block text-sm font-semibold text-neutral-700">
                Usuario
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <User className="h-5 w-5 text-neutral-400" />
                </div>
                <input
                  type="text"
                  value={formData.username}
                  onChange={(e) => setFormData(prev => ({ ...prev, username: e.target.value }))}
                  className="w-full pl-12 pr-4 py-4 bg-white border border-neutral-200 rounded-xl focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-all duration-200 placeholder-neutral-400 text-neutral-900 font-medium"
                  placeholder="Ingresa tu usuario"
                  required
                />
              </div>
            </div>

            {/* Campo de contraseña */}
            <div className="space-y-2">
              <label className="block text-sm font-semibold text-neutral-700">
                Contraseña
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-neutral-400" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={formData.password}
                  onChange={(e) => setFormData(prev => ({ ...prev, password: e.target.value }))}
                  className="w-full pl-12 pr-12 py-4 bg-white border border-neutral-200 rounded-xl focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-all duration-200 placeholder-neutral-400 text-neutral-900 font-medium"
                  placeholder="Ingresa tu contraseña"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-4 flex items-center text-neutral-400 hover:text-neutral-600 transition-colors"
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>

            {/* Botón de envío */}
            <button
              type="submit"
              className="w-full flex items-center justify-center space-x-3 px-6 py-4 bg-red-600 text-white font-semibold rounded-xl hover:bg-red-700 focus:ring-2 focus:ring-red-500/20 focus:ring-offset-2 transition-all duration-200 shadow-lg hover:shadow-xl"
            >
              <LogIn className="w-5 h-5" />
              <span>Acceder</span>
            </button>
          </form>

          {/* Mensaje informativo */}
          <div className="mt-8 text-center">
            <p className="text-sm text-neutral-500">
              Solo personal autorizado
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StaffLoginForm;
