// app/atividades/page.tsx
"use client"

import React, { useState, useEffect } from 'react';
import NavButton from '@/components/Layout/NavButton'; 

// Interface para estruturar os dados da atividade na página
interface Atividade {
    id: number;
    nomeAtividade: string;
    notaAtividade: number;
    dataInicioAtividade: string; 
    dataFimAtividade: string;
    observacao: string;
    aluno: {
        nomeAluno: string;
    };
}

// Estado inicial do formulário para criar/editar
const initialFormState = {
    nomeAtividade: '',
    notaAtividade: 0.0,
    dataInicioAtividade: new Date().toISOString().substring(0, 10),
    dataFimAtividade: new Date().toISOString().substring(0, 10),
    observacao: '',
    alunoId: 1, // Simulação de ID de aluno
};

const AtividadesPage: React.FC = () => {
    const [atividades, setAtividades] = useState<Atividade[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);
    const [isEditing, setIsEditing] = useState<boolean>(false);
    const [currentActivityId, setCurrentActivityId] = useState<number | null>(null);
    const [form, setForm] = useState(initialFormState);
    const [formMessage, setFormMessage] = useState<string | null>(null);

    // --- LÓGICA DE BUSCA (GET) ---
    const fetchAtividades = async () => {
        setLoading(true);
        setError(null);
        try {
            const response = await fetch('/api/atividades'); 
            
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || 'Falha ao buscar atividades.');
            }

            const data = await response.json();
            setAtividades(data.atividades); 
            
        } catch (err: any) {
            console.error('Erro ao buscar dados:', err);
            setError(err.message || 'Erro de conexão com a API.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAtividades();
    }, []);

    // --- LÓGICA DO FORMULÁRIO (Criação/Alteração) ---

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value, type } = e.target;
        setForm(prev => ({
            ...prev,
            [name]: type === 'number' ? parseFloat(value) : value,
        }));
    };

    const handleCreateUpdate = async (e: React.FormEvent) => {
        e.preventDefault();
        setFormMessage(null);

        // A API precisa de rotas PUT (para alteração) e POST (para criação).
        const method = isEditing && currentActivityId ? 'PUT' : 'POST';
        const url = isEditing && currentActivityId ? `/api/atividades?id=${currentActivityId}` : '/api/atividades';
        
        try {
            // Prepara os dados para a API (ajustando o formato da data)
            const payload = {
                ...form,
                notaAtividade: form.notaAtividade,
                dataInicioAtividade: new Date(form.dataInicioAtividade).toISOString(),
                dataFimAtividade: new Date(form.dataFimAtividade).toISOString(),
            };

            const response = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });

            const result = await response.json();

            if (response.ok) {
                setFormMessage(`Atividade ${isEditing ? 'alterada' : 'criada'} com sucesso!`);
                setForm(initialFormState); // Reseta o formulário
                setIsEditing(false);
                setCurrentActivityId(null);
                fetchAtividades(); // Atualiza a lista
            } else {
                setFormMessage(`Erro: ${result.message}`);
                console.error(result.message);
            }
        } catch (error) {
            setFormMessage('Erro de conexão com o servidor.');
            console.error('Erro de CRUD:', error);
        }
    };

    const handleEditClick = (atividade: Atividade) => {
        // Prepara o formulário com os dados da atividade para edição
        setForm({
            nomeAtividade: atividade.nomeAtividade,
            notaAtividade: atividade.notaAtividade,
            // Converte Data ISO para formato YYYY-MM-DD para input[type="date"]
            dataInicioAtividade: atividade.dataInicioAtividade.substring(0, 10),
            dataFimAtividade: atividade.dataFimAtividade.substring(0, 10),
            observacao: atividade.observacao,
            alunoId: 1, // Manter o ID do aluno como 1 para simulação
        });
        setIsEditing(true);
        setCurrentActivityId(atividade.id);
        setFormMessage(null);
    };

    // Usando console.log em vez de alert, conforme as melhores práticas para iFrames.
    const handlePreview = (atividade: Atividade) => {
        const previewMsg = `
            Pré-visualização da Atividade #${atividade.id}
            ------------------------------------------
            Nome: ${atividade.nomeAtividade}
            Nota: ${atividade.notaAtividade}
            Aluno: ${atividade.aluno.nomeAluno}
            Observação: ${atividade.observacao || 'Nenhuma observação.'}
        `;
        console.log(previewMsg);
        alert(`Pré-visualização da Atividade #${atividade.id}:\n\nNome: ${atividade.nomeAtividade}\nNota: ${atividade.notaAtividade}\nAluno: ${atividade.aluno.nomeAluno}\nObservação: ${atividade.observacao}`);
    };

    // --- Renderização do Componente ---
    return (
        <div className="flex flex-col items-center min-h-screen p-4 bg-gray-100 font-sans">
            
            {/* --- Seção de Navegação Superior --- */}
            <div className="w-full max-w-4xl mb-6 flex flex-wrap justify-center gap-2">
                <NavButton href="/avaliacoes">Avaliação Final</NavButton>
                <NavButton href="/planos">Plano de Aula</NavButton>
                <NavButton href="/series">Séries</NavButton>
                <NavButton href="/login">Sair</NavButton>
            </div>

            {/* --- Cartão Principal (Layout estilo Login) --- */}
            <div className="bg-white p-8 rounded-xl shadow-2xl w-full max-w-4xl">
                <h1 className="text-3xl font-extrabold text-center text-gray-800 mb-6 border-b pb-3">
                    Gestão de Atividades
                </h1>

                {/* --- Formulário de CRUD (Criação/Edição) --- */}
                <div className="mb-8 border p-6 rounded-lg bg-indigo-50">
                    <h2 className="text-xl font-semibold mb-4 text-indigo-700">
                        {isEditing ? 'Editar Atividade' : 'Nova Atividade'}
                    </h2>
                    
                    <form onSubmit={handleCreateUpdate} className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {/* Nome da Atividade */}
                            <div className="flex flex-col">
                                <label htmlFor="nomeAtividade" className="text-sm font-medium text-gray-700 mb-1">Nome</label>
                                <input
                                    id="nomeAtividade"
                                    type="text"
                                    name="nomeAtividade"
                                    value={form.nomeAtividade}
                                    onChange={handleChange}
                                    className="p-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500"
                                    required
                                />
                            </div>

                            {/* Nota da Atividade */}
                            <div className="flex flex-col">
                                <label htmlFor="notaAtividade" className="text-sm font-medium text-gray-700 mb-1">Nota</label>
                                <input
                                    id="notaAtividade"
                                    type="number"
                                    name="notaAtividade"
                                    step="0.1"
                                    min="0"
                                    max="10"
                                    value={form.notaAtividade}
                                    onChange={handleChange}
                                    className="p-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500"
                                    required
                                />
                            </div>

                            {/* Data Início */}
                            <div className="flex flex-col">
                                <label htmlFor="dataInicioAtividade" className="text-sm font-medium text-gray-700 mb-1">Data Início</label>
                                <input
                                    id="dataInicioAtividade"
                                    type="date"
                                    name="dataInicioAtividade"
                                    value={form.dataInicioAtividade}
                                    onChange={handleChange}
                                    className="p-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500"
                                    required
                                />
                            </div>

                            {/* Data Fim */}
                            <div className="flex flex-col">
                                <label htmlFor="dataFimAtividade" className="text-sm font-medium text-gray-700 mb-1">Data Fim</label>
                                <input
                                    id="dataFimAtividade"
                                    type="date"
                                    name="dataFimAtividade"
                                    value={form.dataFimAtividade}
                                    onChange={handleChange}
                                    className="p-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500"
                                    required
                                />
                            </div>
                        </div>

                        {/* Observação (Textarea) */}
                        <div className="flex flex-col">
                            <label htmlFor="observacao" className="text-sm font-medium text-gray-700 mb-1">Observação</label>
                            <textarea
                                id="observacao"
                                name="observacao"
                                value={form.observacao}
                                onChange={handleChange}
                                rows={3}
                                className="p-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500"
                            ></textarea>
                        </div>

                        {/* Mensagem de Feedback */}
                        {formMessage && (
                            <div className="p-3 text-sm rounded-lg text-center bg-yellow-100 text-yellow-800">
                                {formMessage}
                            </div>
                        )}

                        {/* Botões de Ação do Formulário */}
                        <div className="flex space-x-4 pt-2">
                            <button
                                type="submit"
                                className={`flex-1 py-2 rounded-lg font-semibold transition ${
                                    isEditing ? 'bg-orange-500 hover:bg-orange-600' : 'bg-indigo-600 hover:bg-indigo-700'
                                } text-white`}
                            >
                                {isEditing ? 'Alterar Atividade' : 'Criar Atividade'}
                            </button>
                            {isEditing && (
                                <button
                                    type="button"
                                    onClick={() => { setIsEditing(false); setCurrentActivityId(null); setForm(initialFormState); setFormMessage(null); }}
                                    className="py-2 px-4 rounded-lg font-semibold bg-gray-300 text-gray-800 hover:bg-gray-400 transition"
                                >
                                    Cancelar Edição
                                </button>
                            )}
                        </div>
                    </form>
                </div>
                
                {/* --- Listagem de Atividades (Tabela/Cards) --- */}
                <h2 className="text-2xl font-bold text-gray-800 mt-8 mb-4">Atividades Cadastradas</h2>
                
                {loading && <div className="text-center text-gray-500">Carregando...</div>}
                {error && <div className="text-red-600 text-center">Erro: {error}</div>}

                {atividades.length === 0 && !loading && !error && (
                    <div className="text-gray-500 text-center p-4 border rounded-lg">Nenhuma atividade encontrada. Comece criando uma!</div>
                )}

                <div className="space-y-4">
                    {atividades.map((atividade) => (
                        <div 
                            key={atividade.id} 
                            className="bg-gray-50 p-4 rounded-lg shadow-sm border border-gray-200 flex justify-between items-center"
                        >
                            <div className="flex-1 min-w-0">
                                <h3 className="text-lg font-semibold text-indigo-700 truncate">{atividade.nomeAtividade}</h3>
                                <p className="text-sm text-gray-600">Aluno: {atividade.aluno.nomeAluno} | Nota: **{atividade.notaAtividade.toFixed(1)}**</p>
                            </div>

                            <div className="flex space-x-2 ml-4">
                                {/* Botão Preview */}
                                <button
                                    onClick={() => handlePreview(atividade)}
                                    className="py-1 px-3 text-sm font-medium text-white bg-blue-500 rounded-md hover:bg-blue-600 transition"
                                    title="Pré-visualizar Detalhes"
                                >
                                    Preview
                                </button>
                                {/* Botão Editar */}
                                <button
                                    onClick={() => handleEditClick(atividade)}
                                    className="py-1 px-3 text-sm font-medium text-white bg-yellow-500 rounded-md hover:bg-yellow-600 transition"
                                    title="Editar Atividade"
                                >
                                    Editar
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default AtividadesPage;
