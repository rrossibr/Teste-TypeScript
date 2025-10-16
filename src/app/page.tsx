"use client"

import React from 'react';
import { useRouter } from 'next/navigation'; 
import AuthForm from '@/components/AuthForm';


interface AuthData {
    usuario: string;
    senha: string;
}

const LoginPage: React.FC = () => {
    
    const router = useRouter(); 
    
    
    const handleLogin = async (data: AuthData) => {
        try {
            const response = await fetch('/api/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(data),
            });

            const result = await response.json();

            if (response.ok) {
                console.log('Sucesso:', result.message);
                alert(`Bem-vindo, ${result.usuario}! Redirecionando...`);
                
                
                router.push('/atividades'); 
                
            } else {
                console.error('Falha no Login:', result.message);
                alert(`Falha no Login: ${result.message}`);
            }
        } catch (error) {
            console.error('Erro de conexão com o servidor:', error);
            alert('Não foi possível conectar ao servidor de autenticação.');
        }
    };

    
    const handleRegister = async (data: AuthData) => {
        try {
            const response = await fetch('/api/register', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(data),
            });

            const result = await response.json();

            if (response.ok) {
                alert(`Usuário ${result.user} criado com sucesso! Por favor, faça o login.`);
                console.log('Cadastro Sucesso:', result.message);
            } else {
                console.error('Falha no Cadastro:', result.message);
                alert(`Falha no Cadastro: ${result.message}`);
            }
        } catch (error) {
            console.error('Erro de conexão com o servidor:', error);
            alert('Erro de conexão ao tentar cadastrar o usuário.');
        }
    };

    return (
        <div className="flex justify-center items-center min-h-screen bg-gray-100">
            <AuthForm onLogin={handleLogin} onRegister={handleRegister} />
        </div>
    );
};

export default LoginPage;