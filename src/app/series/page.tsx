'use client'
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { DeleteOutlined, EditOutlined, CheckCircleFilled, WarningFilled, PlusOutlined } from '@ant-design/icons';
import { Button, Form, Input, Select, DatePicker, InputNumber, Upload, Table, Space, Card, Typography, message, Modal, Spin } from 'antd'; // Mantido para compatibilidade, embora não sejam todos usados

type Serie = {
    id: number;
    nomeDaSerie: string;
    totalAlunos: number;
}

type Aluno = {
    id: number;
    nomeAluno: string;
    idadeAluno: number;
    serieId: number;
    nomeDaSerie: string;
}

type AlunoFormData = {
    id: number | null;
    nomeAluno: string;
    idadeAluno: number | '';
    nomeDaSerieInput: string;
}


const LoadingIndicator = () => (
    <div className="text-center py-8">
        <svg className="animate-spin h-8 w-8 text-indigo-600 mx-auto" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
        <p className="mt-2 text-sm text-gray-500">Carregando...</p>
    </div>
);

const NotificationBanner = ({ message, type, onClose }: { message: string, type: 'success' | 'error', onClose: () => void }) => {
    if (!message) return null;
    const baseClass = "fixed top-20 right-4 z-50 p-4 rounded-lg shadow-lg max-w-sm flex items-center transition-opacity duration-300";
    const successClass = "bg-green-100 border border-green-400 text-green-700";
    const errorClass = "bg-red-100 border border-red-400 text-red-700";
    const Icon = type === 'success' ? CheckCircleFilled : WarningFilled;
    const iconColor = type === 'success' ? 'text-green-500' : 'text-red-500';

    return (
        <div className={`${baseClass} ${type === 'success' ? successClass : errorClass}`}>
            <Icon className={`mr-3 ${iconColor} text-xl`} />
            <div className="flex-grow">
                <p className="font-semibold">{type === 'success' ? 'Sucesso!' : 'Erro'}</p>
                <p className="text-sm">{message}</p>
            </div>
            <button onClick={onClose} className="ml-4 text-gray-500 hover:text-gray-700">
                &times;
            </button>
        </div>
    );
};

const ConfirmationModal = ({ isOpen, title, message, onConfirm, onCancel }: { isOpen: boolean, title: string, message: string, onConfirm: () => void, onCancel: () => void }) => {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm">
            <div className="bg-white rounded-xl shadow-2xl max-w-sm w-full p-6 m-4">
                <h3 className="text-xl font-bold text-gray-800 border-b pb-3 mb-4">{title}</h3>
                <p className="text-gray-600 mb-6">{message}</p>
                <div className="flex justify-end space-x-3">
                    <button onClick={onCancel} className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-100 transition">
                        Cancelar
                    </button>
                    <button onClick={onConfirm} className="px-4 py-2 border border-transparent rounded-lg text-sm font-medium text-white bg-red-600 hover:bg-red-700 transition">
                        Confirmar Exclusão
                    </button>
                </div>
            </div>
        </div>
    );
};

const NavBar: React.FC = () => {
    const handleNavigation = (path: string) => {
        window.location.href = path;
    };
    const secondaryButtonClass = "px-4 py-2 rounded-lg font-semibold transition duration-150 ease-in-out whitespace-nowrap cursor-pointer bg-white hover:bg-gray-100 text-indigo-600 border border-indigo-500";
    const logoutButtonClass = "px-4 py-2 rounded-lg font-semibold transition duration-150 ease-in-out whitespace-nowrap cursor-pointer bg-red-500 hover:bg-red-600 text-white";

    return (
        <nav className="fixed top-0 left-0 right-0 z-20 bg-white shadow-md">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex justify-between items-center h-16">
                    <div className="flex-shrink-0">
                        <span className="text-xl font-bold text-indigo-700">Portal Educacional</span>
                    </div>
                    <div className="flex items-center space-x-3 sm:space-x-4">
                        <button onClick={() => handleNavigation('/avaliacaoFinal')} className={secondaryButtonClass}>
                            Avaliação Final
                        </button>
                        <button onClick={() => handleNavigation('/planodeaula')} className={secondaryButtonClass}>
                            Plano de Aula
                        </button>
                        <button onClick={() => handleNavigation('/atividades')} className={secondaryButtonClass}>
                            Atividades
                        </button>
                        <button onClick={() => handleNavigation('/')} className={logoutButtonClass}>
                            Sair
                        </button>
                    </div>
                </div>
            </div>
        </nav>
    );
};



async function apiFetch<T>(url: string, method: string = 'GET', data?: any): Promise<{ data: T | null, error: string | null }> {
    try {
        const options: RequestInit = {
            method,
            headers: { 'Content-Type': 'application/json' },
        };
        if (data) options.body = JSON.stringify(data);

        const response = await fetch(url, options);

        if (response.status === 204 || method === 'DELETE') {
            return { data: null, error: null };
        }

        const responseData = await response.json();

        if (!response.ok) {
            const errorMessage = responseData.message || `Erro ${response.status}: Falha na requisição.`;
            return { data: null, error: errorMessage };
        }

        return { data: responseData as T, error: null };
    } catch (err: any) {
        console.error(`Erro na requisição ${method} para ${url}:`, err);
        return { data: null, error: 'Erro de conexão com o servidor.' };
    }
}



const AlunosManager: React.FC = () => {
    const initialFormData: AlunoFormData = { id: null, nomeAluno: '', idadeAluno: '', nomeDaSerieInput: '' };
    const [formData, setFormData] = useState<AlunoFormData>(initialFormData);
    const [newSerieName, setNewSerieName] = useState('');

    const [loading, setLoading] = useState(false);
    const [loadingDependencies, setLoadingDependencies] = useState(true);

    const [alunos, setAlunos] = useState<Aluno[]>([]);
    const [series, setSeries] = useState<Serie[]>([]);
    const [selectedSerieFilter, setSelectedSerieFilter] = useState<string>('Todos');

    const [notification, setNotification] = useState<{ message: string, type: 'success' | 'error' } | null>(null);
    const [modalState, setModalState] = useState<{ isOpen: boolean, aluno: Aluno | null }>({ isOpen: false, aluno: null });

    const isEditing = formData.id !== null;

    const resetForm = useCallback(() => {
        setFormData(initialFormData);
        document.getElementById('formCard')?.scrollIntoView({ behavior: 'smooth' });
    }, []);

    const showNotification = useCallback((message: string, type: 'success' | 'error') => {
        setNotification({ message, type });
        setTimeout(() => setNotification(null), 5000);
    }, []);

    const handleAlunoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: name === 'idadeAluno' ? (value === '' ? '' : Number(value)) : value,
        }));
    };

    const loadDependencies = useCallback(async () => {
        setLoadingDependencies(true);
        const [alunosResponse, seriesResponse] = await Promise.all([
            apiFetch<{ alunos: Aluno[] }>('/api/alunos'),
            apiFetch<{ series: Serie[] }>('/api/series'),
        ]);

        if (alunosResponse.error) {
            showNotification(`Erro ao carregar alunos: ${alunosResponse.error}`, 'error');
        } else if (alunosResponse.data?.alunos) {
            setAlunos(alunosResponse.data.alunos);
        }

        if (seriesResponse.error) {
            showNotification(`Erro ao carregar séries: ${seriesResponse.error}`, 'error');
        } else if (seriesResponse.data?.series) {
            setSeries(seriesResponse.data.series);
        }

        setLoadingDependencies(false);
    }, [showNotification]);

    useEffect(() => {
        loadDependencies();
    }, [loadDependencies]);


    // Atualiza séries após ação no aluno
    const reloadSeries = async () => {
        const res = await apiFetch<{ series: Serie[] }>('/api/series');
        if (res.data) setSeries(res.data.series);
    };

    // CADASTRO DE ALUNOS 
    const handleAlunoSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        const { id, nomeAluno, idadeAluno, nomeDaSerieInput } = formData;
        const trimmedSerieName = nomeDaSerieInput.trim();

        const payload = {
            id,
            nomeAluno: nomeAluno.trim(),
            idadeAluno: Number(idadeAluno),
            nomeDaSerie: trimmedSerieName,
        };

        if (!payload.nomeAluno || payload.idadeAluno < 1 || !payload.nomeDaSerie) {
            showNotification('Preencha Nome, Idade (válida) e Série.', 'error');
            setLoading(false);
            return;
        }

        const isCreation = id === null;
        const url = '/api/alunos';
        const method = isCreation ? 'POST' : 'PUT';

        const { data, error } = await apiFetch<{ message: string, aluno: Aluno }>(url, method, payload);

        if (error) {
            showNotification(error, 'error');
        } else if (data?.aluno) {
            if (isCreation) {
                setAlunos(prev => [...prev, data.aluno]);
            } else {
                setAlunos(prev => prev.map(a => a.id === data.aluno.id ? data.aluno : a));
            }

            reloadSeries(); 
            showNotification(data.message, 'success');
            resetForm();
        }

        setLoading(false);
    };

    // CADASTRO DE SÉRIES VAZIAS 
    const handleSeriesSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        const trimmedName = newSerieName.trim();
        if (!trimmedName) {
            showNotification('O nome da série não pode ser vazio.', 'error');
            setLoading(false);
            return;
        }

        const payload = { nomeDaSerie: trimmedName };
        const { data, error } = await apiFetch<{ message: string, serie: Serie }>('/api/series', 'POST', payload);

        if (error) {
            showNotification(error, 'error');
        } else if (data?.serie) {
            setSeries(prev => [...prev, { ...data.serie, totalAlunos: 0 } as Serie]);
            setNewSerieName('');
            showNotification(data.message, 'success');
        }

        setLoading(false);
    }

    const handleEdit = (aluno: Aluno) => {
        setFormData({
            id: aluno.id,
            nomeAluno: aluno.nomeAluno,
            idadeAluno: aluno.idadeAluno,
            nomeDaSerieInput: aluno.nomeDaSerie,
        });
        document.getElementById('formCard')?.scrollIntoView({ behavior: 'smooth' });
    };

    const handleDelete = async () => {
        const alunoToDelete = modalState.aluno;
        if (!alunoToDelete) return;

        setLoading(true);
        setModalState({ isOpen: false, aluno: null });

        const url = `/api/alunos/${alunoToDelete.id}`;
        const { error } = await apiFetch(url, 'DELETE');

        if (error) {
            showNotification(error, 'error');
        } else {
            setAlunos(prev => prev.filter(a => a.id !== alunoToDelete.id));
            reloadSeries(); 
            showNotification(`Aluno(a) ${alunoToDelete.nomeAluno} excluído(a) com sucesso.`, 'success');
        }

        setLoading(false);
    };

    // Filtros e Dados
    const uniqueSeriesForFilter = useMemo(() => {
        const seriesNames = Array.from(new Set(series.map(s => s.nomeDaSerie))).sort();
        return ['Todos', ...seriesNames];
    }, [series]);

    const filteredAlunos = useMemo(() => {
        if (selectedSerieFilter === 'Todos') return alunos;
        return alunos.filter(aluno => aluno.nomeDaSerie === selectedSerieFilter);
    }, [alunos, selectedSerieFilter]);


    if (loadingDependencies) {
        return (
            <div className="min-h-screen bg-gray-50 font-sans">
                <NavBar />
                <div className="pt-20 p-4 sm:p-8 max-w-7xl mx-auto">
                    <LoadingIndicator />
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 font-sans">
            <NavBar />

            <div className="pt-20 p-4 sm:p-8 max-w-7xl mx-auto">

                <header className="text-center mb-8">
                    <h1 className="text-3xl font-extrabold text-gray-900">Gerenciamento de Alunos</h1>
                    <p className="mt-2 text-lg text-gray-500">Cadastre e edite alunos, e crie novas séries.</p>
                </header>

                {/* FORMULÁRIO DE CADASTRO/EDIÇÃO DE ALUNO */}
                <div id="formCard" className="max-w-4xl mx-auto bg-white p-6 sm:p-8 rounded-xl shadow-2xl mb-12 border-t-4 border-indigo-600">
                    <h2 className="text-2xl font-semibold text-gray-800 border-b pb-3 mb-6">
                        {isEditing ? `Editar Aluno: ${formData.nomeAluno}` : 'Cadastrar Novo Aluno'}
                    </h2>

                    <form onSubmit={handleAlunoSubmit}>
                        <div className="grid grid-cols-1 md:grid-cols-6 gap-6">

                            <div className="md:col-span-3">
                                <label htmlFor="nomeAluno" className="block text-sm font-medium text-gray-700">Nome do Aluno *</label>
                                <input
                                    type="text"
                                    id="nomeAluno"
                                    name="nomeAluno"
                                    value={formData.nomeAluno}
                                    onChange={handleAlunoChange}
                                    required
                                    className="mt-1 block w-full rounded-md border border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 p-2 text-gray-900"
                                    placeholder="Ex: Maria da Silva"
                                />
                            </div>

                            <div className="md:col-span-1">
                                <label htmlFor="idadeAluno" className="block text-sm font-medium text-gray-700">Idade *</label>
                                <input
                                    type="number"
                                    id="idadeAluno"
                                    name="idadeAluno"
                                    value={formData.idadeAluno}
                                    onChange={handleAlunoChange}
                                    min={1}
                                    max={99}
                                    required
                                    className="mt-1 block w-full rounded-md border border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 p-2 text-gray-900"
                                />
                            </div>

                <div className="md:col-span-2">
    <label htmlFor="nomeDaSerieInput" className="block text-sm font-medium text-gray-700">Nome da Série *</label>
    <Select
        id="nomeDaSerieInput"
        showSearch
        allowClear
        value={formData.nomeDaSerieInput || undefined}
        placeholder="Digite ou selecione uma série"
        onChange={(value) => setFormData(prev => ({ ...prev, nomeDaSerieInput: value || '' }))}
        onSearch={(value) => setFormData(prev => ({ ...prev, nomeDaSerieInput: value }))}
        filterOption={(input, option) =>
            (option?.children as unknown as string).toLowerCase().includes(input.toLowerCase())
        }
        className="mt-1 w-full"
    >
        {series.map((serie) => (
            <Select.Option key={serie.id} value={serie.nomeDaSerie}>
                {serie.nomeDaSerie}
            </Select.Option>
        ))}
    </Select>
    <p className="mt-1 text-xs text-gray-500">
        A série será criada se não existir.
    </p>
</div>

                        </div>

                        <div className="flex justify-end space-x-4 pt-6 mt-4 border-t border-gray-100">
                            {isEditing && (
                                <button
                                    type="button"
                                    onClick={resetForm}
                                    className="w-full sm:w-auto px-6 py-2 border border-yellow-500 rounded-lg shadow-sm text-sm font-medium text-yellow-700 bg-yellow-50 hover:bg-yellow-100 transition duration-150"
                                    disabled={loading}
                                >
                                    Cancelar Edição
                                </button>
                            )}
                            <button
                                type="submit"
                                className="w-full sm:w-auto px-6 py-2 border border-transparent rounded-lg shadow-md text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition duration-150 flex items-center justify-center"
                                disabled={loading}
                            >
                                {loading ? (
                                    <div className="flex items-center space-x-2">
                                        <svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24">...</svg>
                                        <span>{isEditing ? 'Salvando...' : 'Cadastrando...'}</span>
                                    </div>
                                ) : (
                                    isEditing ? 'Salvar Edição' : 'Cadastrar Aluno'
                                )}
                            </button>
                        </div>
                    </form>
                </div>

                {/* FORMULÁRIO DE CADASTRO DE SÉRIE VAZIA */}
                <div className="max-w-4xl mx-auto bg-gray-100 p-6 sm:p-8 rounded-xl shadow-inner mb-12">
                    <h2 className="text-xl font-semibold text-gray-700 border-b pb-3 mb-4 flex items-center">
                        <PlusOutlined className="mr-2 text-indigo-500"/> Cadastrar Nova Série Vazia
                    </h2>
                    <form onSubmit={handleSeriesSubmit}>
                        <div className="flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-4">
                            <div className="flex-grow">
                                <label htmlFor="newSerieName" className="sr-only">Nome da Nova Série</label>
                                <input
                                    type="text"
                                    id="newSerieName"
                                    value={newSerieName}
                                    onChange={(e) => setNewSerieName(e.target.value)}
                                    required
                                    className="block w-full rounded-md border border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 p-2 text-gray-900"
                                    placeholder="Nome da série para criar (ex: 3º Ano Matutino)"
                                />
                            </div>
                            <button
                                type="submit"
                                className="w-full sm:w-auto px-6 py-2 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 transition duration-150 flex items-center justify-center"
                                disabled={loading || !newSerieName.trim()}
                            >
                                {loading ? 'Criando...' : 'Criar Série'}
                            </button>
                        </div>
                    </form>
                </div>


                {/* ÁREA DA TABELA E FILTRO */}
                <div className="max-w-4xl mx-auto">
                    <h2 className="text-2xl font-bold text-gray-800 mb-4">
                        Alunos Cadastrados ({alunos.length})
                    </h2>

                    <div className="mb-6 p-4 bg-white rounded-xl shadow-md border border-gray-100 flex items-center space-x-4">
                        <label htmlFor="serieFilter" className="block text-sm font-medium text-gray-700 whitespace-nowrap">Filtrar por Série:</label>
                        <select
                            id="serieFilter"
                            value={selectedSerieFilter}
                            onChange={(e) => setSelectedSerieFilter(e.target.value)}
                            className="mt-1 block w-full rounded-md border border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 p-2 text-gray-900 bg-white"
                        >
                            {uniqueSeriesForFilter.map((serieName) => (
                                <option key={serieName} value={serieName}>
                                    {serieName} ({series.find(s => s.nomeDaSerie === serieName)?.totalAlunos || 0} alunos)
                                </option>
                            ))}
                        </select>
                    </div>


                    {alunos.length === 0 && (
                        <p className="text-center text-gray-500 py-8 border rounded-lg bg-white shadow-md">
                            Nenhum aluno cadastrado.
                        </p>
                    )}

                    {alunos.length > 0 && (
                        <>
                            <p className="text-sm text-gray-600 mb-2">
                                Exibindo: <span className="font-semibold text-indigo-700">{filteredAlunos.length}</span> aluno(s)
                                {selectedSerieFilter !== 'Todos' && ` da série "${selectedSerieFilter}"`}
                            </p>
                            <div className="overflow-x-auto rounded-xl shadow-2xl border border-gray-200">
                                <table className="min-w-full divide-y divide-gray-200">
                                    <thead className="bg-indigo-50">
                                        <tr>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-indigo-700 uppercase tracking-wider">Nome</th>
                                            <th className="px-6 py-3 text-center text-xs font-medium text-indigo-700 uppercase tracking-wider">Idade</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-indigo-700 uppercase tracking-wider">Série</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-indigo-700 uppercase tracking-wider hidden sm:table-cell">ID</th>
                                            <th className="px-6 py-3 text-center text-xs font-medium text-indigo-700 uppercase tracking-wider">Ações</th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white divide-y divide-gray-100">
                                        {filteredAlunos.map((aluno: Aluno) => (
                                            <tr key={aluno.id} className="hover:bg-indigo-50/50 transition duration-100">
                                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{aluno.nomeAluno}</td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-center font-bold text-gray-700">{aluno.idadeAluno}</td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                                    <span className="inline-flex items-center px-3 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 shadow-sm">
                                                        {aluno.nomeDaSerie}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 hidden sm:table-cell">#{aluno.id}</td>
                                                <td className="px-6 py-4 whitespace-nowrap text-center text-sm font-medium space-x-2">
                                                    <button
                                                        onClick={() => handleEdit(aluno)}
                                                        className="p-1.5 rounded-full text-indigo-600 hover:bg-indigo-100 transition disabled:opacity-50"
                                                        disabled={loading}
                                                        title="Editar"
                                                    >
                                                        <EditOutlined />
                                                    </button>
                                                    <button
                                                        onClick={() => setModalState({ isOpen: true, aluno: aluno })}
                                                        className="p-1.5 rounded-full text-red-600 hover:bg-red-100 transition disabled:opacity-50"
                                                        disabled={loading}
                                                        title="Excluir"
                                                    >
                                                        <DeleteOutlined />
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </>
                    )}
                </div>
            </div>

            <NotificationBanner
                message={notification?.message || ''}
                type={notification?.type || 'success'}
                onClose={() => setNotification(null)}
            />

            <ConfirmationModal
                isOpen={modalState.isOpen}
                title="Confirmação"
                message={`Deseja excluir o(a) aluno(a) ${modalState.aluno?.nomeAluno}?`}
                onConfirm={handleDelete}
                onCancel={() => setModalState({ isOpen: false, aluno: null })}
            />

            {loading && (
                <div className="fixed inset-0 bg-white bg-opacity-70 z-40 flex items-center justify-center">
                    <LoadingIndicator />
                </div>
            )}
        </div>
    );
};

export default AlunosManager;