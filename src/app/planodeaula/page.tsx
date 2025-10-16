'use client'

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';


const API_BASE_URL = '/api';
const UPLOAD_API_PATH = `${API_BASE_URL}/upload`;
const SERIES_API_URL = `${API_BASE_URL}/series`;
const PLANO_AULA_API_URL = `${API_BASE_URL}/planosdeaula`; 
const PREVIEW_API_URL = `${API_BASE_URL}/preview`;


interface Serie {
    id: number;
    nomeDaSerie: string;
}

interface PlanoAulaResponse {
    id: number;
    dataPlanoDeAula: string | Date;
    anotacoes: string;
    serieId: number;
    serie: {
        nomeDaSerie: string;
    };
    arquivoPlanoDeAula?: string;
}

interface FormData {
    dataPlano: string;
    anotacoes: string;
    serieId: string;
}


const NavBar: React.FC = () => {
    const router = useRouter();

    return (
        <nav className="fixed top-0 left-0 right-0 z-10 bg-white shadow-md">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex justify-between items-center h-16">
                    <div className="flex-shrink-0">
                        <span className="text-xl font-bold text-indigo-700">Portal Educacional</span>
                    </div>
                    <div className="flex items-center space-x-3 sm:space-x-4">
                        <button onClick={() => router.push('/atividades')} className="px-4 py-2 rounded-lg font-semibold bg-white hover:bg-gray-100 text-indigo-600 border border-indigo-500 transition">
                            Atividades
                        </button>
                        <button onClick={() => router.push('/avaliacaoFinal')} className="px-4 py-2 rounded-lg font-semibold bg-white hover:bg-gray-100 text-indigo-600 border border-indigo-500 transition">
                            Avaliação Final
                        </button>
                        <button onClick={() => router.push('/series')} className="px-4 py-2 rounded-lg font-semibold bg-white hover:bg-gray-100 text-indigo-600 border border-indigo-500 transition">
                            Séries
                        </button>
                        <button onClick={() => router.push('/')} className="px-4 py-2 rounded-lg font-semibold bg-red-500 hover:bg-red-600 text-white transition">
                            Sair
                        </button>
                    </div>
                </div>
            </div>
        </nav>
    );
};


const LoadingIndicator: React.FC = () => (
    <div className="flex items-center justify-center space-x-2 p-4 text-indigo-600">
        <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
        <span>Carregando...</span>
    </div>
);

// FUNÇÕES UTILITÁRIAS 
const fetchWithRetry = async (url: string, options: RequestInit = {}, retries: number = 3): Promise<any> => {
    for (let i = 0; i < retries; i++) {
        try {
            const response = await fetch(url, options);
            if (!response.ok) {
                if (response.status === 204) return {};
                const errorBody = await response.json().catch(() => ({ message: `Erro HTTP ${response.status}` }));
                throw new Error(errorBody.message || `Erro na API: ${response.status}`);
            }
            if (response.status === 204) return {};
            return response.json();
        } catch (error: any) {
            if (i < retries - 1) {
                await new Promise(resolve => setTimeout(resolve, 1000 * (2 ** i)));
            } else {
                throw error;
            }
        }
    }
};

const getFileNameFromPath = (filePath?: string): string => {
    if (!filePath) return '';
    if (filePath.startsWith('/uploads/')) {
        return filePath.replace('/uploads/', '');
    }
    return filePath.split('/').pop() || filePath;
};

const formatDate = (dateString: string | Date): string => {
    const date = dateString instanceof Date ? dateString : new Date(dateString);
    return new Date(date.getTime() + date.getTimezoneOffset() * 60000).toLocaleDateString('pt-BR');
};


const PreviewModal: React.FC<{ plano: PlanoAulaResponse | null; onClose: () => void }> = ({ plano, onClose }) => {
    const [viewMode, setViewMode] = useState<'notes' | 'file'>('notes');
    const [iframeLoading, setIframeLoading] = useState(true);
    const [iframeError, setIframeError] = useState(false);

    useEffect(() => {
        if (plano) {
            setViewMode('notes');
            setIframeLoading(true);
            setIframeError(false);
        }
    }, [plano]);

    if (!plano) return null;

    const hasFile = plano.arquivoPlanoDeAula && plano.arquivoPlanoDeAula.trim() !== '';
    const filename = getFileNameFromPath(plano.arquivoPlanoDeAula);
    const fileExtension = filename ? filename.substring(filename.lastIndexOf('.')).toLowerCase() : '';
    const isDocType = fileExtension === '.doc' || fileExtension === '.docx';
    const isPdfType = fileExtension === '.pdf';
    const filePreviewUrl = filename ? `${PREVIEW_API_URL}?filename=${encodeURIComponent(filename)}` : null;

    const handleDownload = () => {
        if (filePreviewUrl) {
            window.open(filePreviewUrl, '_blank');
        }
    };

    const renderContent = () => {
        if (viewMode === 'notes') {
            return (
                <div className="h-full flex flex-col">
                    <h4 className="font-semibold text-indigo-700 mb-2">Anotações / Conteúdo:</h4>
                    <div className="text-gray-700 bg-indigo-50 p-3 rounded-lg flex-grow overflow-y-auto whitespace-pre-wrap border border-indigo-200">
                        {plano.anotacoes}
                    </div>
                </div>
            );
        }

        if (!hasFile) {
            return (
                <div className="flex flex-col items-center justify-center h-full p-8 bg-gray-50 border border-gray-200 rounded-lg">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-16 h-16 text-gray-400 mb-4">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m5.232 4.137a1.125 1.125 0 011.23-1.077l3.528.882a1.125 1.125 0 011.11 1.637l-3.232 4.505a1.125 1.125 0 01-1.23.084l-4.321-2.946a1.125 1.125 0 01-.084-1.23zm-1.059 7.994l-3.528-.882a1.125 1.125 0 01-1.11-1.637l3.232-4.505a1.125 1.125 0 011.23-.084l4.321 2.946a1.125 1.125 0 01.084 1.23z" />
                    </svg>
                    <h3 className="text-xl font-bold mb-2 text-gray-800">Nenhum Arquivo Anexado</h3>
                    <p className="text-gray-600 text-center">Este Plano de Aula não possui um arquivo anexado.</p>
                </div>
            );
        }

        if (isDocType) {
            return (
                <div className="flex flex-col items-center justify-center h-full p-8 bg-gray-50 border border-gray-200 rounded-lg">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-16 h-16 text-blue-400 mb-4">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m.75 12l3 3m0 0l3-3m-3 3v-6" />
                    </svg>
                    <h3 className="text-xl font-bold mb-2 text-gray-800">Arquivo Word Detectado</h3>
                    <p className="text-gray-600 mb-6 text-center">
                        Arquivos .DOC ou .DOCX não podem ser visualizados diretamente no navegador.
                    </p>
                    <button 
                        onClick={handleDownload} 
                        className="px-6 py-2 text-sm font-medium text-white rounded-lg shadow-md transition duration-150 bg-blue-600 hover:bg-blue-700"
                    >
                        Baixar Arquivo
                    </button>
                </div>
            );
        }

        if (isPdfType && filePreviewUrl) {
            return (
                <>
                    {iframeLoading && (
                        <div className="absolute inset-0 flex items-center justify-center bg-white/80 z-10 rounded-lg">
                            <LoadingIndicator />
                        </div>
                    )}
                    <iframe
                        src={filePreviewUrl}
                        title="Preview do Plano de Aula"
                        className={`w-full h-full border-2 border-indigo-300 rounded-lg ${iframeLoading ? 'opacity-0' : 'opacity-100'}`}
                        onLoad={() => setIframeLoading(false)}
                        onError={() => {
                            setIframeLoading(false);
                            setIframeError(true);
                        }}
                    />
                </>
            );
        }

        return (
            <div className="flex flex-col items-center justify-center h-full p-8 bg-gray-50 border border-gray-200 rounded-lg">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-16 h-16 text-red-400 mb-4">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
                </svg>
                <h3 className="text-xl font-bold mb-2 text-gray-800">Erro ao Carregar Arquivo</h3>
                <p className="text-gray-600 mb-6 text-center">Não foi possível visualizar o arquivo.</p>
                <button 
                    onClick={handleDownload} 
                    className="px-6 py-2 text-sm font-medium text-white rounded-lg shadow-md transition duration-150 bg-blue-600 hover:bg-blue-700"
                >
                    Baixar Arquivo
                </button>
            </div>
        );
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 p-4">
            <div className="bg-white p-6 rounded-xl shadow-2xl max-w-4xl w-full h-[90vh] flex flex-col">
                <h3 className="text-2xl font-bold text-indigo-800 mb-2">
                    {plano.serie.nomeDaSerie} - {formatDate(plano.dataPlanoDeAula)}
                </h3>
                <p className="text-sm text-gray-500 mb-4 border-b pb-2">
                    {filename ? `Arquivo: ${filename}` : 'Apenas Anotações Disponíveis'}
                </p>

                <div className="flex space-x-2 mb-4">
                    <button 
                        onClick={() => setViewMode('notes')}
                        className={`px-4 py-2 text-sm font-medium rounded-lg transition ${viewMode === 'notes' ? 'bg-indigo-600 text-white' : 'bg-gray-200 text-gray-800 hover:bg-indigo-100'}`}
                    >
                        Ver Anotações
                    </button>
                    {hasFile && (
                        <button 
                            onClick={() => setViewMode('file')}
                            className={`px-4 py-2 text-sm font-medium rounded-lg transition ${viewMode === 'file' ? 'bg-indigo-600 text-white' : 'bg-gray-200 text-gray-800 hover:bg-indigo-100'}`}
                        >
                            {isDocType ? 'Baixar Arquivo' : 'Visualizar Arquivo'}
                        </button>
                    )}
                </div>

                <div className="flex-grow overflow-hidden relative mb-4">
                    {renderContent()}
                </div>

                <div className="pt-4 border-t flex justify-end space-x-3">
                    {hasFile && (
                        <button 
                            onClick={handleDownload} 
                            className="px-4 py-2 font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition"
                        >
                            Baixar Arquivo
                        </button>
                    )}
                    <button 
                        onClick={onClose} 
                        className="px-4 py-2 font-semibold text-gray-700 bg-gray-200 rounded-lg hover:bg-gray-300 transition"
                    >
                        Fechar
                    </button>
                </div>
            </div>
        </div>
    );
};


const PlanosDeAulaManager: React.FC = () => {
    const [series, setSeries] = useState<Serie[]>([]);
    const [planos, setPlanos] = useState<PlanoAulaResponse[]>([]);
    const [loading, setLoading] = useState<boolean>(false);
    const [loadingDependencies, setLoadingDependencies] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);
    const [isEditing, setIsEditing] = useState<boolean>(false);
    const [currentPlanoId, setCurrentPlanoId] = useState<number | null>(null);
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [formMessage, setFormMessage] = useState<string | null>(null);
    const [previewPlano, setPreviewPlano] = useState<PlanoAulaResponse | null>(null);
    const [filterSerieId, setFilterSerieId] = useState<string>('todos');

    const getInitialFormData = (seriesList: Serie[] = series): FormData => ({
        dataPlano: new Date().toISOString().substring(0, 10),
        anotacoes: '',
        serieId: seriesList.length > 0 ? String(seriesList[0].id) : '',
    });

    const [formData, setFormData] = useState<FormData>(getInitialFormData());

    const handleFileUpload = async (file: File): Promise<string> => {
        const formData = new FormData();
        formData.append('file', file);
        
        const response = await fetch(UPLOAD_API_PATH, {
            method: 'POST',
            body: formData,
        });

        if (!response.ok) {
            const errorBody = await response.json();
            throw new Error(errorBody.message || 'Falha no upload do arquivo.');
        }

        const data = await response.json();
        return data.databasePath;
    };

    const fetchDependencies = useCallback(async () => {
        setLoadingDependencies(true);
        try {
            const seriesData = await fetchWithRetry(SERIES_API_URL);
            
            if (seriesData && seriesData.series) {
                const fetchedSeries = seriesData.series;
                setSeries(fetchedSeries);

                if (fetchedSeries.length > 0) {
                    setFormData(prev => ({ 
                        ...prev, 
                        serieId: prev.serieId || String(fetchedSeries[0].id)
                    }));
                }
            }
        } catch (err: any) {
            setError(`Falha ao carregar séries: ${err.message}`);
        } finally {
            setLoadingDependencies(false);
        }
    }, []);

    const fetchPlanos = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const data = await fetchWithRetry(PLANO_AULA_API_URL);
            setPlanos(data.planos?.map((p: PlanoAulaResponse) => ({
                ...p,
                arquivoPlanoDeAula: p.arquivoPlanoDeAula || '',
            })) || []);
        } catch (err: any) {
            setError(`Falha ao carregar Planos: ${err.message}`);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchDependencies();
        fetchPlanos();
    }, [fetchDependencies, fetchPlanos]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
        setFormMessage(null);
        setError(null);
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            const allowedExtensions = ['.pdf', '.doc', '.docx'];
            const fileExtension = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();
            const isAllowedType = allowedExtensions.includes(fileExtension);
            const isLt5M = file.size / 1024 / 1024 < 5;
            
            if (!isAllowedType) {
                setFormMessage('Apenas PDF, DOC ou DOCX são permitidos.');
                e.target.value = '';
                setSelectedFile(null);
                return;
            }
            if (!isLt5M) {
                setFormMessage('Arquivo deve ser menor que 5MB!');
                e.target.value = '';
                setSelectedFile(null);
                return;
            }

            setSelectedFile(file);
        } else {
            setSelectedFile(null);
        }
        setFormMessage(null);
        setError(null);
    };

    const resetForm = () => {
        setFormData(getInitialFormData(series));
        setIsEditing(false);
        setCurrentPlanoId(null);
        setSelectedFile(null);
        setFormMessage(null);
        setError(null);
        const fileInput = document.getElementById('arquivo') as HTMLInputElement;
        if (fileInput) fileInput.value = '';
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        setFormMessage(null);

        const payload = {
            dataPlano: formData.dataPlano,
            conteudo: formData.anotacoes,
            serieId: parseInt(formData.serieId),
            arquivoPlanoDeAula: '',
        };

        try {
            let fileUrl = '';
            const existingPlano = planos.find(p => p.id === currentPlanoId);
            
            if (selectedFile) {
                fileUrl = await handleFileUpload(selectedFile);
            } else if (isEditing) {
                fileUrl = existingPlano?.arquivoPlanoDeAula || '';
            }

            payload.arquivoPlanoDeAula = fileUrl;

            const method = isEditing ? 'PUT' : 'POST';
            const url = isEditing 
                ? `${PLANO_AULA_API_URL}?id=${currentPlanoId}`
                : PLANO_AULA_API_URL;

            await fetchWithRetry(url, {
                method: method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });
            
            setFormMessage(isEditing ? 'Plano atualizado com sucesso! ✅' : 'Plano cadastrado com sucesso! ✅');
            resetForm();
            await fetchPlanos();
        } catch (err: any) {
            setError(`Falha: ${err.message} ❌`);
        } finally {
            setLoading(false);
        }
    };

    const handleEdit = (plano: PlanoAulaResponse) => {
        setCurrentPlanoId(plano.id);
        setIsEditing(true);
        setFormData({
            dataPlano: new Date(plano.dataPlanoDeAula).toISOString().substring(0, 10),
            anotacoes: plano.anotacoes,
            serieId: String(plano.serieId),
        });
        setSelectedFile(null);
        setFormMessage(null);
        setError(null);
        const fileInput = document.getElementById('arquivo') as HTMLInputElement;
        if (fileInput) fileInput.value = '';
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleDelete = async (id: number) => {
        if (window.confirm("Tem certeza que deseja deletar este Plano de Aula?")) {
            setLoading(true);
            setError(null);
            try {
                await fetchWithRetry(`${PLANO_AULA_API_URL}?id=${id}`, { method: 'DELETE' });
                setFormMessage('Plano deletado com sucesso! 🗑️');
                setPlanos(prev => prev.filter(p => p.id !== id));
            } catch (err: any) {
                setError(`Falha ao deletar: ${err.message} ❌`);
            } finally {
                setLoading(false);
            }
        }
    };

    const filteredPlanos = planos.filter(plano => 
        filterSerieId === 'todos' || String(plano.serieId) === filterSerieId
    );

    if (loadingDependencies) {
        return (
            <div className="min-h-screen bg-gray-50 p-4 sm:p-8">
                <LoadingIndicator />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50">
            <NavBar />
            
            <div className="pt-20 p-4 sm:p-30">

                
                <div className="max-w-4xl mx-auto bg-white shadow-xl rounded-xl p-6 mb-8 border border-indigo-200">
                    <h2 className="text-2xl font-bold text-indigo-600 mb-4 border-b pb-2">
                        {isEditing ? 'Editar Plano de Aula' : 'Novo Plano de Aula'}
                    </h2>

                    {(error || formMessage) && (
                        <div className={`border-l-4 p-4 mb-4 rounded ${error ? 'bg-red-100 border-red-500 text-red-700' : 'bg-green-100 border-green-500 text-green-700'}`}>
                            <p className="font-bold">{error ? 'Erro!' : 'Sucesso!'}</p>
                            <p>{error || formMessage}</p>
                        </div>
                    )}
                    
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label htmlFor="serieId" className="block text-sm font-medium text-gray-700">Série *</label>
                                <select
                                    id="serieId"
                                    name="serieId"
                                    value={formData.serieId}
                                    onChange={handleChange}
                                    required
                                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 p-2 border text-black"
                                    disabled={loading}
                                >
                                    <option value="">Selecione a Série</option>
                                    {series.map((s: Serie) => (
                                        <option key={s.id} value={s.id}>{s.nomeDaSerie}</option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label htmlFor="dataPlano" className="block text-sm font-medium text-gray-700">Data do Plano *</label>
                                <input
                                    type="date"
                                    id="dataPlano"
                                    name="dataPlano"
                                    value={formData.dataPlano}
                                    onChange={handleChange}
                                    required
                                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 p-2 border text-black"
                                    disabled={loading}
                                />
                            </div>
                            
                            <div className="md:col-span-2">
                                <label htmlFor="anotacoes" className="block text-sm font-medium text-gray-700">Anotações / Conteúdo *</label>
                                <textarea
                                    id="anotacoes"
                                    name="anotacoes"
                                    rows={4}
                                    value={formData.anotacoes}
                                    onChange={handleChange}
                                    required
                                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 p-2 border text-black"
                                    placeholder="Descreva o conteúdo, metodologia ou observações..."
                                    disabled={loading}
                                ></textarea>
                            </div>
                            
                            <div className="md:col-span-2">
                                <label htmlFor="arquivo" className="block text-sm font-medium text-gray-700">
                                    Anexar Arquivo (Opcional)
                                </label>
                                <p className="text-xs text-gray-500 mb-1">Formatos: PDF, DOC, DOCX | Máximo: 5MB</p>
                                <input
                                    type="file"
                                    id="arquivo"
                                    name="arquivo"
                                    onChange={handleFileChange}
                                    disabled={loading}
                                    accept=".pdf,.doc,.docx"
                                    className="mt-1 block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
                                />
                                {isEditing && !selectedFile && planos.find(p => p.id === currentPlanoId)?.arquivoPlanoDeAula && (
                                    <p className="text-xs text-gray-500 mt-1">
                                        Arquivo atual: <strong>{getFileNameFromPath(planos.find(p => p.id === currentPlanoId)?.arquivoPlanoDeAula)}</strong>
                                    </p>
                                )}
                            </div>
                        </div>

                        <div className="flex justify-end space-x-4 pt-4 border-t mt-4">
                            {isEditing && (
                                <button
                                    type="button"
                                    onClick={resetForm}
                                    className="px-4 py-2 border border-red-500 rounded-md shadow-sm text-sm font-medium text-red-700 bg-white hover:bg-red-50 transition duration-150"
                                    disabled={loading}
                                >
                                    Cancelar Edição
                                </button>
                            )}
                            <button
                                type="submit"
                                className="px-6 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition duration-150 flex items-center justify-center"
                                disabled={loading || !formData.serieId || !formData.dataPlano || !formData.anotacoes}
                            >
                                {loading ? (
                                    <div className="flex items-center space-x-2">
                                        <svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                        </svg>
                                        <span>{isEditing ? 'Atualizando...' : 'Cadastrando...'}</span>
                                    </div>
                                ) : (
                                    isEditing ? 'Atualizar Plano' : 'Cadastrar Plano'
                                )}
                            </button>
                        </div>
                    </form>
                </div>

                <div className="max-w-6xl mx-auto">
                    <h2 className="text-2xl font-bold text-gray-800 mb-4">
                        Planos de Aula Cadastrados ({filteredPlanos.length})
                    </h2>

                    <div className="mb-4 flex items-center space-x-4">
                        <label htmlFor="filterSerie" className="text-sm font-medium text-gray-700 whitespace-nowrap">Filtrar por Série:</label>
                        <select
                            id="filterSerie"
                            name="filterSerie"
                            value={filterSerieId}
                            onChange={(e) => setFilterSerieId(e.target.value)}
                            className="block rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 p-2 border text-black w-full sm:w-64"
                            disabled={loading}
                        >
                            <option value="todos">Todas as Séries</option>
                            {series.map((s: Serie) => (
                                <option key={`filter-${s.id}`} value={s.id}>{s.nomeDaSerie}</option>
                            ))}
                        </select>
                    </div>

                    {loading && planos.length === 0 && <LoadingIndicator />}

                    {!loading && filteredPlanos.length === 0 && (
                        <div className="text-center p-10 bg-white rounded-xl shadow-md text-gray-500 border border-gray-200">
                            {filterSerieId === 'todos' 
                                ? 'Nenhum Plano de Aula cadastrado ainda. 📝'
                                : 'Nenhum Plano de Aula encontrado para a Série selecionada.'
                            }
                        </div>
                    )}
                    
                    {!loading && filteredPlanos.length > 0 && (
                        <div className="overflow-x-auto rounded-lg shadow-xl border border-gray-200">
                            <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-indigo-50">
                                    <tr>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-indigo-700 uppercase tracking-wider">Data</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-indigo-700 uppercase tracking-wider">Série</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-indigo-700 uppercase tracking-wider">Conteúdo (Resumo)</th>
                                        <th className="px-6 py-3 text-center text-xs font-medium text-indigo-700 uppercase tracking-wider">Arquivo</th>
                                        <th className="px-6 py-3 text-center text-xs font-medium text-indigo-700 uppercase tracking-wider">Ações</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-100">
                                    {filteredPlanos.map((plano: PlanoAulaResponse) => {
                                        const isFileAttached = plano.arquivoPlanoDeAula && plano.arquivoPlanoDeAula.trim() !== '';
                                        
                                        return (
                                            <tr key={plano.id} className="hover:bg-gray-50 transition">
                                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                                    {formatDate(plano.dataPlanoDeAula)}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                    {plano.serie.nomeDaSerie}
                                                </td>
                                                <td className="px-6 py-4 max-w-xs truncate text-sm text-gray-500">
                                                    {plano.anotacoes.substring(0, 80)}{plano.anotacoes.length > 80 ? '...' : ''}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-center text-sm">
                                                    {isFileAttached ? (
                                                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                                            Sim
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                                                            Não
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-center text-sm font-medium">
                                                    <div className="flex justify-center space-x-2">
                                                        <button
                                                            onClick={() => setPreviewPlano(plano)}
                                                            className="text-indigo-600 hover:text-indigo-900 transition duration-150 p-2 rounded-md bg-indigo-50 hover:bg-indigo-100"
                                                            title="Visualizar Conteúdo/Anexo"
                                                        >
                                                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                                                                <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                                                                <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                                            </svg>
                                                        </button>
                                                        <button
                                                            onClick={() => handleEdit(plano)}
                                                            className="text-yellow-600 hover:text-yellow-900 transition duration-150 p-2 rounded-md bg-yellow-50 hover:bg-yellow-100"
                                                            title="Editar"
                                                        >
                                                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                                                                <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" />
                                                            </svg>
                                                        </button>
                                                        <button
                                                            onClick={() => handleDelete(plano.id)}
                                                            className="text-red-600 hover:text-red-900 transition duration-150 p-2 rounded-md bg-red-50 hover:bg-red-100"
                                                            title="Deletar"
                                                            disabled={loading}
                                                        >
                                                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                                                                <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
                                                            </svg>
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>

            <PreviewModal plano={previewPlano} onClose={() => setPreviewPlano(null)} />
        </div>
    );
};

export default PlanosDeAulaManager;