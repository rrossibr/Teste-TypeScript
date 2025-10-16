"use client";

import React, { useState, FormEvent } from 'react';
import styles from '../styles/AuthForm.module.css';

interface AuthData {
  usuario: string;
  senha: string;
}

interface AuthFormProps {
  onLogin: (data: AuthData) => void;
  onRegister: (data: AuthData) => void;
}

const AuthForm: React.FC<AuthFormProps> = ({ onLogin, onRegister }) => {
  const [isLoginView, setIsLoginView] = useState(true);
  const [usuario, setUsuario] = useState('');
  const [senha, setSenha] = useState('');

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    
    const data: AuthData = { usuario, senha };
    
    if (isLoginView) {
      onLogin(data);
    } else {
      onRegister(data);
    }
  };

  const formTitle = isLoginView ? 'Acessar Conta' : 'Criar Conta';
  const submitButtonText = isLoginView ? 'Entrar' : 'Cadastrar';
  const toggleText = isLoginView 
    ? 'Não tem uma conta? Cadastre-se' 
    : 'Já tem uma conta? Faça Login';

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <h2 className={styles.title}>{formTitle}</h2>
        
        <form className={styles.form} onSubmit={handleSubmit}>
          
          <div className={styles.inputGroup}>
            <label htmlFor="usuario" className={styles.label}>Usuário</label>
            <input
              type="text"
              id="usuario"
              placeholder="Digite seu usuário"
              value={usuario}
              onChange={(e) => setUsuario(e.target.value)}
              className={styles.input}
              required
            />
          </div>
          
          <div className={styles.inputGroup}>
            <label htmlFor="senha" className={styles.label}>Senha</label>
            <input
              type="password"
              id="senha"
              placeholder="Digite sua senha"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              className={styles.input}
              required
            />
          </div>
          
          <button type="submit" className={styles.primaryButton}>
            {submitButtonText}
          </button>
        </form>
        
        <button
          type="button"
          className={styles.secondaryButton}
          onClick={() => setIsLoginView(!isLoginView)}
        >
          {toggleText}
        </button>
      </div>
    </div>
  );
};

export default AuthForm;
