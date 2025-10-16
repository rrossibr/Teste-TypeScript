'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';


const NavBar: React.FC = () => {
    const handleLogout = () => {
        window.location.href = '/'; 
    };

    const handleNavigation = (path: string) => {
        window.location.href = path;
    };

    const navButtonClass = "px-4 py-2 rounded-lg font-semibold transition duration-150 ease-in-out whitespace-nowrap cursor-pointer";
    const secondaryButtonClass = `${navButtonClass} bg-white hover:bg-gray-100 text-indigo-600 border border-indigo-500`;
    const logoutButtonClass = `${navButtonClass} bg-red-500 hover:bg-red-600 text-white`;
    const activeButtonClass = `${navButtonClass} bg-indigo-600 hover:bg-indigo-700 text-white`;


    return (
        <nav className="fixed top-0 left-0 right-0 z-20 bg-white shadow-md">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex justify-between items-center h-16">
                    <div className="flex-shrink-0">
                        <span className="text-xl font-bold text-indigo-700">Portal Educacional</span>
                    </div>
                    <div className="flex items-center space-x-3 sm:space-x-4">
                        <button onClick={() => handleNavigation('/planodeaula')} className={secondaryButtonClass}>
                            Plano de Aula
                        </button>
                        <button onClick={() => handleNavigation('/atividades')} className={secondaryButtonClass}>
                            Atividades
                        </button>
                        <button onClick={() => handleNavigation('/series')} className={secondaryButtonClass}>
                             Séries
                        </button>
                        <button onClick={handleLogout} className={logoutButtonClass}>
                            Sair
                        </button>
                    </div>
                </div>
            </div>
        </nav>
    );
};

const LoadingIndicator = () => (
    <div className="text-center py-8">
        <svg className="animate-spin h-8 w-8 text-indigo-600 mx-auto" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
        <p className="mt-2 text-sm text-gray-500">Carregando dados...</p>
    </div>
);


interface ConfirmationModalProps {
    show: boolean;
    onConfirm: () => void;
    onCancel: () => void;
    isLoading: boolean;
    message: string;
}

const ConfirmationModal: React.FC<ConfirmationModalProps> = ({ show, onConfirm, onCancel, isLoading, message }) => {
    if (!show) return null;

    return (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-75 overflow-y-auto h-full w-full z-50 flex items-center justify-center">
            <div className="relative p-5 border w-96 shadow-lg rounded-md bg-white">
                <h3 className="text-lg leading-6 font-medium text-gray-900">Confirmação</h3>
                <div className="mt-2 px-3 py-2">
                    <p className="text-sm text-gray-500">{message}</p>
                </div>
                <div className="mt-4 flex justify-end space-x-3">
                    <button
                        onClick={onCancel}
                        className="px-4 py-2 bg-gray-200 text-gray-800 text-sm font-medium rounded-md hover:bg-gray-300 transition duration-150"
                        disabled={isLoading}
                    >
                        Cancelar
                    </button>
                    <button
                        onClick={onConfirm}
                        className="px-4 py-2 bg-red-600 text-white text-sm font-medium rounded-md hover:bg-red-700 transition duration-150 disabled:bg-red-400 flex items-center"
                        disabled={isLoading}
                    >
                        {isLoading ? 'Excluindo...' : 'Confirmar'}
                    </button>
                </div>
            </div>
        </div>
    );
};


const simpleFetch = async (url: string, options: RequestInit = {}): Promise<any> => {
    try {
        const response = await fetch(url, options);
        if (!response.ok) {
            const errorBody = await response.json().catch(() => ({ message: `Erro HTTP ${response.status}` }));
            throw new Error(errorBody.message || `Erro HTTP: ${response.status}`);
        }
        return response.headers.get('content-type')?.includes('application/json')
            ? await response.json()
            : response.text();
    } catch (error: any) {
        console.error("Erro na requisição:", error.message);
        throw new Error(`Falha na comunicação: ${error.message}`);
    }
};


const formatDisplayDate = (date: string | Date): string => {
    if (!date) return 'N/A';
    try {
        const d = typeof date === 'string' ? new Date(date) : date;
        if (!isNaN(d.getTime())) {
            return d.toLocaleDateString('pt-BR', { year: 'numeric', month: '2-digit', day: '2-digit' });
        }
        return String(date).split('T')[0].split('-').reverse().join('/');
    } catch {
        return 'N/A';
    }
};

const getTodayDateString = () => {
    return new Date().toISOString().split('T')[0];
};


interface Serie {
    id: number;
    nomeDaSerie: string;
}

interface Aluno {
    id: number;
    nomeAluno: string;
    serieId: number;
}

interface AtividadeDoAluno {
    id: number;
    nomeAtividade: string;
    notaCorrigida: number | null; 
    dataFimAtividade: string | Date;
}

interface AvaliacaoFinal {
    id: number;
    serieId: number;
    alunoId: number;
    mediaAtividade: number; 
    resumoAtividades: string; 
    dataAvaliacao: string | Date; 
    atividadesSelecionadasIds: number[]; 
    aluno?: { id: number; nomeAluno: string }; 
    serie?: { id: number; nomeDaSerie: string }; 
}

interface FormData {
    id: number | null;
    serieId: string;
    alunoId: string;
    resumoAtividades: string;
    dataAvaliacao: string;
    atividadesSelecionadasIds: number[]; 
}

const getInitialFormData = (): FormData => ({
    id: null,
    serieId: '',
    alunoId: '',
    resumoAtividades: '',
    dataAvaliacao: getTodayDateString(),
    atividadesSelecionadasIds: [],
});


const AvaliacaoFinalApp: React.FC = () => {
   
    const [formData, setFormData] = useState<FormData>(getInitialFormData);
    const [avaliacoes, setAvaliacoes] = useState<AvaliacaoFinal[]>([]);
    const [series, setSeries] = useState<Serie[]>([]);
    const [alunos, setAlunos] = useState<Aluno[]>([]);
    
    const [atividadesCorrigidas, setAtividadesCorrigidas] = useState<AtividadeDoAluno[]>([]);
    const [calculatedMedia, setCalculatedMedia] = useState<number | null>(null);

    const [loading, setLoading] = useState(false);
    const [loadingDependencies, setLoadingDependencies] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [warning, setWarning] = useState<string | null>(null); 

    const [isEditing, setIsEditing] = useState(false);
    const [showModal, setShowModal] = useState(false);
    const [avaliacaoToDelete, setAvaliacaoToDelete] = useState<AvaliacaoFinal | null>(null);
    const [filterTableSerieId, setFilterTableSerieId] = useState<string>(''); 

    
    const resetForm = useCallback(() => {
        setFormData(getInitialFormData());
        setIsEditing(false);
        setError(null);
        setWarning(null); 
        setCalculatedMedia(null);
        setAtividadesCorrigidas([]); 
    }, []);
    
    
    const fetchAvaliacoes = useCallback(async () => {
        setLoading(true);
        try {
            const data = await simpleFetch('/api/avaliacoes');
            
            const populatedAvaliacoes = (data.avaliacoes || data).map((av: any) => ({
                ...av,
                atividadesSelecionadasIds: av.atividadesSelecionadasIds || [],
            }));
            
            setAvaliacoes(populatedAvaliacoes); 
            setError(null);
        } catch (err: any) {
            console.error(err);
            setError(`Erro ao carregar avaliações: ${err.message}`);
            setAvaliacoes([]);
        } finally {
            setLoading(false);
        }
    }, []); 

    
    const fetchDependencies = useCallback(async () => {
        setLoadingDependencies(true);
        try {
            const [seriesResponse, alunosResponse] = await Promise.all([
                simpleFetch('/api/series'), 
                simpleFetch('/api/alunos'),
            ]);
            
            setSeries(seriesResponse.series || seriesResponse);
            setAlunos(alunosResponse.alunos || alunosResponse);
        } catch (err: any) {
            console.error('Erro ao carregar dependências:', err);
            setError('Erro ao carregar dados de Séries e Alunos.');
        } finally {
            setLoadingDependencies(false);
        }
    }, []);

    
    const fetchAtividadesCorrigido = useCallback(async (alunoId: number) => {
        try {
            const url = `/api/avaliacoes?alunoAtividades=true&alunoId=${alunoId}`;
            const data = await simpleFetch(url);
            
            if (data && Array.isArray(data.atividades)) {
                setAtividadesCorrigidas(data.atividades as AtividadeDoAluno[]);
            } else {
                setAtividadesCorrigidas([]);
            }
        } catch (error) {
            console.error("Erro ao buscar atividades do aluno:", error);
            setAtividadesCorrigidas([]);
        }
    }, []);


   
    useEffect(() => {
        fetchDependencies();
    }, [fetchDependencies]);

    useEffect(() => {
        if (!loadingDependencies) {
            fetchAvaliacoes();
        }
    }, [loadingDependencies, fetchAvaliacoes]);


      
    const alunosFiltrados = useMemo(() => alunos.filter(
        (a) => String(a.serieId) === formData.serieId
    ), [alunos, formData.serieId]);
    
   

    const avaliacoesFiltradas = useMemo(() => {
        if (!filterTableSerieId) {
            return avaliacoes;
        }
        const serieIdNum = parseInt(filterTableSerieId);
        return avaliacoes.filter(av => av.serieId === serieIdNum);
    }, [avaliacoes, filterTableSerieId]);


    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        
        if (name === 'serieId' && value !== formData.serieId) {
            setFormData(prev => ({
                ...prev,
                [name]: value,
                alunoId: '', 
                atividadesSelecionadasIds: [], 
            }));
            setAtividadesCorrigidas([]); 
            setCalculatedMedia(null);
            return;
        }

        if (name === 'alunoId' && value !== formData.alunoId) {
            setFormData(prev => ({
                ...prev,
                [name]: value,
                atividadesSelecionadasIds: [], 
            }));
            setCalculatedMedia(null);
            return;
        }
        
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleActivityToggle = (activityId: number) => {
        setFormData(prev => {
            const currentIds = prev.atividadesSelecionadasIds;
            if (currentIds.includes(activityId)) {
                return {
                    ...prev,
                    atividadesSelecionadasIds: currentIds.filter(id => id !== activityId)
                };
            } else {
                return {
                    ...prev,
                    atividadesSelecionadasIds: [...currentIds, activityId]
                };
            }
        });
    };

    
    useEffect(() => {
        const alunoId = parseInt(formData.alunoId);
        if (!isNaN(alunoId) && formData.alunoId !== '') {
            fetchAtividadesCorrigido(alunoId); 
        } else {
            setAtividadesCorrigidas([]); 
        }
    }, [formData.alunoId, fetchAtividadesCorrigido]);


    
    useEffect(() => {
        if (formData.alunoId === '' || formData.atividadesSelecionadasIds.length === 0) {
            setCalculatedMedia(0.0);
            return;
        }

        const atividadesSelecionadas = atividadesCorrigidas.filter(
            atividade => formData.atividadesSelecionadasIds.includes(atividade.id)
        );

        if (atividadesSelecionadas.length === 0) {
            setCalculatedMedia(0.0);
            return;
        }

        const totalNotas = atividadesSelecionadas.reduce((sum, atividade) => sum + (atividade.notaCorrigida || 0), 0);
        const media = totalNotas / atividadesSelecionadas.length;
        
        setCalculatedMedia(parseFloat(media.toFixed(1)));
        
    }, [formData.atividadesSelecionadasIds, atividadesCorrigidas]);
    
// --- HANDLERS DE PERSISTÊNCIA ---

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        
        const { id, serieId, alunoId, resumoAtividades, dataAvaliacao } = formData; 
        
        if (!serieId || !alunoId || !resumoAtividades.trim() || !dataAvaliacao || calculatedMedia === null) {
             setError('Preencha todos os campos e selecione atividades para o cálculo da Média.');
             setWarning(null);
             return;
        }

        if (calculatedMedia <= 0.0) {
            setError('A Média deve ser maior que zero. Selecione as atividades com notas válidas.');
            setWarning(null);
            return;
        }

        setLoading(true);
        setError(null);
        setWarning(null); 
        
        let finalId = id;
        let method = id ? 'PUT' : 'POST';

        const payload = {
            id: finalId || undefined,
            serieId: parseInt(serieId),
            alunoId: parseInt(alunoId),
            mediaAtividade: calculatedMedia, 
            resumoAtividades: resumoAtividades,
            dataAvaliacao: dataAvaliacao,
            
        };

        try {
            const url = finalId ? `/api/avaliacoes?id=${finalId}` : '/api/avaliacoes'; 
            
            const response = await simpleFetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });
            
            if (response.message) {
                setWarning(response.message);
            } else {
                setWarning('Avaliação salva com sucesso!');
            }
            
            resetForm(); 
            await fetchAvaliacoes(); 
        } catch (err: any) {
            console.error(err);
            setError(`Falha ao salvar avaliação: ${err.message}`);
        } finally {
            setLoading(false);
        }
    };
    
   
    const handleEdit = useCallback(async (avaliacao: AvaliacaoFinal) => {
        setIsEditing(true);
        setError(null);
        setWarning(null); 
        
        setCalculatedMedia(avaliacao.mediaAtividade); 
        
        const dateStr = String(avaliacao.dataAvaliacao);
        const dataIso = dateStr.split('T')[0] || dateStr;
        const alunoId = avaliacao.alunoId;
        
        await fetchAtividadesCorrigido(alunoId);

        setFormData({
            id: avaliacao.id,
            serieId: String(avaliacao.serieId),
            alunoId: String(avaliacao.alunoId),
            resumoAtividades: avaliacao.resumoAtividades,
            dataAvaliacao: dataIso,
            atividadesSelecionadasIds: [], 
        });
        
        document.getElementById('formCard')?.scrollIntoView({ behavior: 'smooth' });
    }, [fetchAtividadesCorrigido]);

    const confirmDelete = (avaliacao: AvaliacaoFinal) => {
        setAvaliacaoToDelete(avaliacao);
        setShowModal(true);
    };

    const executeDelete = async () => {
        if (!avaliacaoToDelete) return;

        setLoading(true);
        const id = avaliacaoToDelete.id;

        try {
            await simpleFetch(`/api/avaliacoes?id=${id}`, { method: 'DELETE' });
            setWarning("Avaliação excluída com sucesso!");
            await fetchAvaliacoes();
            resetForm();
        } catch (err: any) {
            console.error(err);
            setError(`Erro ao excluir: ${err.message}`);
        } finally {
            setLoading(false);
            setShowModal(false);
            setAvaliacaoToDelete(null);
        }
    };


    if (loadingDependencies) {
        return (
            <div className="min-h-screen bg-gray-50 p-4 sm:p-8 font-sans">
                <LoadingIndicator />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 font-sans">
            <NavBar />
            
            <div className="pt-20 p-4 sm:p-20 max-w-7xl mx-auto">
               
                <ConfirmationModal 
                    show={showModal}
                    onConfirm={executeDelete}
                    onCancel={() => setShowModal(false)}
                    isLoading={loading}
                    message={`Tem certeza que deseja excluir a avaliação de ${avaliacaoToDelete?.aluno?.nomeAluno || 'este aluno'}?`}
                />

                <form id="formCard" onSubmit={handleSubmit} className="max-w-4xl mx-auto bg-white shadow-xl rounded-xl p-6 mb-8 border border-indigo-200">
                    <h2 className="text-2xl font-bold text-indigo-600 mb-4 border-b pb-2">
                        {isEditing ? 'Editar Avaliação' : 'Nova Avaliação Final'}
                    </h2>

                    {error && (
                        <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 mb-4 rounded" role="alert">
                            <p className="font-bold">Erro!</p>
                            <p>{error}</p>
                        </div>
                    )}
                    
                    {warning && (
                        <div className="bg-green-100 border-l-4 border-green-500 text-green-700 p-4 mb-4 rounded" role="alert">
                            <p className="font-bold">Sucesso!</p>
                            <p>{warning}</p>
                        </div>
                    )}

                    <div className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            
                            <div className="col-span-1">
                                <label htmlFor="serieId" className="block text-sm font-medium text-black">Série</label>
                                <select
                                    id="serieId"
                                    name="serieId"
                                    value={formData.serieId}
                                    onChange={handleChange}
                                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 p-2 border text-black"
                                >
                                    <option value="">Selecione a Série</option>
                                    {series.map((s: Serie) => (
                                        <option key={s.id} value={s.id}>{s.nomeDaSerie}</option>
                                    ))}
                                </select>
                            </div>

                            
                            <div className="col-span-1">
                                <label htmlFor="alunoId" className="block text-sm font-medium text-black">Aluno</label>
                                <select
                                    id="alunoId"
                                    name="alunoId"
                                    value={formData.alunoId}
                                    onChange={handleChange}
                                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 p-2 border disabled:bg-gray-100 text-black"
                                    disabled={!formData.serieId || alunosFiltrados.length === 0}
                                >
                                    <option value="">Selecione o Aluno</option>
                                    {alunosFiltrados.map((a: Aluno) => (
                                        <option key={a.id} value={a.id}>{a.nomeAluno}</option>
                                    ))}
                                </select>
                            </div>

                            
                            <div className="col-span-1">
                                <label htmlFor="mediaCalculada" className="block text-sm font-medium text-black">Média (Calculada)</label>
                                <input
                                    type="text"
                                    id="mediaCalculada"
                                    name="mediaCalculada"
                                    value={
                                        calculatedMedia === null || calculatedMedia === 0.0 && formData.atividadesSelecionadasIds.length === 0
                                            ? 'Aguardando seleção...' 
                                            : calculatedMedia.toFixed(1)
                                    }
                                    readOnly 
                                    disabled
                                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm p-2 border disabled:bg-gray-200 font-bold text-center text-black"
                                />
                            </div>
                            
                            
                            {formData.alunoId && atividadesCorrigidas.length > 0 && (
                                <div className="md:col-span-3 mt-4 p-4 border rounded-xl bg-indigo-50/50">
                                    <h3 className="text-lg font-semibold text-indigo-700 mb-3">Selecione as Atividades para o Cálculo da Média</h3>
                                    <div className="grid grid-cols-1 sm:grid-cols-3 md:grid-cols-4 gap-3 max-h-56 overflow-y-auto pr-2">
                                        {atividadesCorrigidas.map((atividade) => (
                                            <div key={atividade.id} className="flex items-start space-x-2 bg-white p-3 rounded-lg shadow-sm hover:shadow-md transition duration-150 border border-gray-200">
                                                <input
                                                    id={`atividade-${atividade.id}`}
                                                    name="atividadesSelecionadasIds"
                                                    type="checkbox"
                                                    checked={formData.atividadesSelecionadasIds.includes(atividade.id)}
                                                    onChange={() => handleActivityToggle(atividade.id)}
                                                    className="h-4 w-4 mt-1 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500"
                                                />
                                                <label htmlFor={`atividade-${atividade.id}`} className="text-sm font-medium text-gray-700 flex-grow cursor-pointer">
                                                    <span className="font-semibold text-gray-900 line-clamp-1" title={atividade.nomeAtividade}>{atividade.nomeAtividade}</span>
                                                    <span className="ml-0 font-extrabold text-lg block" style={{ color: (atividade.notaCorrigida || 0) >= 7.0 ? '#10B981' : '#EF4444' }}>
                                                        Nota: {(atividade.notaCorrigida || 0).toFixed(1)}
                                                    </span>
                                                    <span className="text-xs text-gray-500 block">
                                                        {formatDisplayDate(atividade.dataFimAtividade)}
                                                    </span>
                                                </label>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                            
                            {formData.alunoId && atividadesCorrigidas.length === 0 && (
                                <div className="md:col-span-3 mt-4 p-4 border rounded-xl bg-yellow-50/50 text-center text-sm text-yellow-800 border-yellow-300">
                                    Nenhuma atividade **corrigida** encontrada para o aluno selecionado. A média será **$0.0$** até que você lance uma nota corrigida.
                                </div>
                            )}

                            
                            <div className="md:col-span-3">
                                <label htmlFor="dataAvaliacao" className="block text-sm font-medium text-black">Data da Avaliação</label>
                                <input
                                    type="date"
                                    id="dataAvaliacao"
                                    name="dataAvaliacao"
                                    value={formData.dataAvaliacao}
                                    onChange={handleChange}
                                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 p-2 border text-black"
                                />
                            </div>
                            
                            
                            <div className="md:col-span-3">
                                <label htmlFor="resumoAtividades" className="block text-sm font-medium text-black">Status/Oberservação</label>
                                <textarea
                                    id="resumoAtividades"
                                    name="resumoAtividades"
                                    rows={3}
                                    value={formData.resumoAtividades}
                                    onChange={handleChange}
                                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 p-2 border text-black"
                                    placeholder="Descreva o desempenho geral do aluno e as atividades consideradas para esta média..."
                                ></textarea>
                            </div>
                        </div>

                        <div className="flex justify-end space-x-3 mt-6">
                            {isEditing && (
                                <button 
                                    type="button" 
                                    onClick={resetForm}
                                    className="px-6 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition duration-150"
                                >
                                    Cancelar Edição
                                </button>
                            )}
                            <button
                                type="submit"
                                disabled={loading}
                                className="px-6 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition duration-150 disabled:bg-indigo-400 flex items-center justify-center space-x-2"
                            >
                                {loading ? (
                                    <>
                                        <LoadingIndicator />
                                        <span>Salvando...</span>
                                    </>
                                ) : (
                                    <span>{isEditing ? 'Atualizar Avaliação' : 'Criar Avaliação Final'}</span>
                                )}
                            </button>
                        </div>
                    </div>
                </form>

                <div className="mt-12 bg-white shadow-xl rounded-xl p-6">
                    <h2 className="text-2xl font-bold text-indigo-600 mb-4 border-b pb-2">
                        Avaliações Registradas
                        <span className="ml-3 text-lg font-normal text-gray-500">({avaliacoesFiltradas.length})</span>
                    </h2>
                    
                    {/* NOVO FILTRO DE SÉRIE PARA A TABELA */}
                    <div className="mb-6 flex items-center space-x-3">
                        <label htmlFor="filterTableSerie" className="block text-sm font-medium text-gray-700">Filtrar por Série:</label>
                        <select
                            id="filterTableSerie"
                            name="filterTableSerie"
                            value={filterTableSerieId}
                            onChange={(e) => setFilterTableSerieId(e.target.value)}
                            className="block w-48 rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 p-2 border text-black"
                        >
                            <option value="">Todas as Séries</option>
                            {series.map((s: Serie) => (
                                <option key={s.id} value={s.id}>{s.nomeDaSerie}</option>
                            ))}
                        </select>
                        {filterTableSerieId && (
                            <button
                                type="button"
                                onClick={() => setFilterTableSerieId('')}
                                className="text-sm font-medium text-indigo-600 hover:text-indigo-800 transition duration-150"
                            >
                                Limpar Filtro
                            </button>
                        )}
                    </div>
                    {/* FIM DO NOVO FILTRO */}

                    {loading && <LoadingIndicator />}
                    {!loading && avaliacoesFiltradas.length === 0 ? (
                        <p className="text-center text-gray-500 py-6">Nenhuma avaliação final encontrada.</p>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-gray-50">
                                    <tr>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Aluno</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Série</th>
                                        <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Média</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Data</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status/Observação</th>
                                        <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Ações</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-200">
                                    {avaliacoesFiltradas.map((avaliacao) => (
                                        <tr key={avaliacao.id} className="hover:bg-indigo-50 transition duration-100">
                                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                                {avaliacao.aluno?.nomeAluno || 'Aluno Não Encontrado'}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                {avaliacao.serie?.nomeDaSerie || 'Série Não Encontrada'}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm font-extrabold text-center"
                                                style={{ color: avaliacao.mediaAtividade >= 7.0 ? '#10B981' : '#EF4444' }}>
                                                {avaliacao.mediaAtividade.toFixed(1)}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                {formatDisplayDate(avaliacao.dataAvaliacao)}
                                            </td>
                                            <td className="px-6 py-4 text-sm text-gray-500 max-w-xs truncate" title={avaliacao.resumoAtividades}>
                                                {avaliacao.resumoAtividades}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium flex justify-center space-x-2">
                                                <button
                                                    type="button"
                                                    onClick={() => handleEdit(avaliacao)}
                                                    className="text-indigo-600 hover:text-indigo-900 transition duration-150"
                                                    title="Editar Avaliação"
                                                >
                                                    Editar
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => confirmDelete(avaliacao)}
                                                    className="text-red-600 hover:text-red-900 transition duration-150"
                                                    title="Excluir Avaliação"
                                                >
                                                    Excluir
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
            
            <footer className="py-4 text-center text-xs text-gray-500">
                &copy; {new Date().getFullYear()} Portal Educacional. Desenvolvido com Next.js, Prisma e Tailwind CSS.
            </footer>
        </div>
    );
};

export default AvaliacaoFinalApp;