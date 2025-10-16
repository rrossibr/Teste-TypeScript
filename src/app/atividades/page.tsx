'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { 
    PlusOutlined, 
    EditOutlined, 
    DeleteOutlined, 
    CalendarOutlined, 
    FileTextOutlined,
    EyeOutlined,
    UploadOutlined,
    CloseCircleOutlined,
    DownloadOutlined
} from '@ant-design/icons';
import { 
    Input, 
    Button, 
    Form, 
    DatePicker, 
    InputNumber, 
    Select, 
    Upload, 
    Card, 
    Popconfirm,
    Empty,
    Alert,
    Modal,
    Table,
    Space,
    Tooltip,
    message
} from 'antd';
import { useForm } from 'antd/lib/form/Form';
import { UploadFile } from 'antd/lib/upload'; 
import moment from 'moment'; 
import { ColumnType } from 'antd/es/table';

const { TextArea } = Input;
const { Option } = Select;

interface Serie {
    id: number;
    nomeDaSerie: string;
}

interface Aluno {
    id: number;
    nomeAluno: string;
    serieId: number;
}

interface Atividade {
    id: number;
    nomeAtividade: string;
    notaAtividade: number;
    notaCorrigida: number | null;
    dataInicioAtividade: string;
    dataFimAtividade: string;
    observacao: string;
    arquivoAtividade: string | null;
    alunoId: number;
    aluno?: { 
        id: number;
        nomeAluno: string;
        serieId: number;
    }
}

const API_BASE_URL = '/api'; 
const UPLOAD_API_PATH = `${API_BASE_URL}/upload`; 
const ATIVIDADES_API_URL = `${API_BASE_URL}/atividades`;
const ALUNOS_API_URL = `${API_BASE_URL}/alunos`;
const SERIES_API_URL = `${API_BASE_URL}/series`;



const AtividadesPage: React.FC = () => {
    const [form] = useForm();
    const [atividades, setAtividades] = useState<Atividade[]>([]);
    const [alunos, setAlunos] = useState<Aluno[]>([]);
    const [series, setSeries] = useState<Serie[]>([]);
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [editMode, setEditMode] = useState(false);
    const [currentAtividadeId, setCurrentAtividadeId] = useState<number | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [filterSerieId, setFilterSerieId] = useState<number | 'all' | null>('all');
    const [selectedSerieId, setSelectedSerieId] = useState<number | null>(null);
    const [previewModalVisible, setPreviewModalVisible] = useState(false);
    const [previewFileUrl, setPreviewFileUrl] = useState('');
    const [previewFileName, setPreviewFileName] = useState(''); 
    const [previewFileType, setPreviewFileType] = useState('');
    const [iframeError, setIframeError] = useState(false);

    const fetchSeries = useCallback(async () => {
        try {
            const response = await fetch(SERIES_API_URL); 
            if (!response.ok) throw new Error('Falha ao carregar séries.');
            const data = await response.json();
            setSeries(data.series || []);
        } catch (err: any) {
            console.error(err);
            setError("Erro ao carregar Séries.");
        }
    }, []);

    const fetchAlunos = useCallback(async () => {
        try {
            const response = await fetch(ALUNOS_API_URL);
            if (!response.ok) throw new Error('Falha ao carregar alunos.');
            const data = await response.json();
            setAlunos(data.alunos || []);
        } catch (err: any) {
            setError(err.message);
        }
    }, []);

    const fetchAtividades = useCallback(async () => {
        setLoading(true);
        try {
            const response = await fetch(ATIVIDADES_API_URL);
            if (!response.ok) throw new Error('Falha ao carregar atividades.');
            const data = await response.json();
            setAtividades(data.atividades || []);
            setError(null);
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchSeries();
        fetchAlunos();
        fetchAtividades();
    }, [fetchSeries, fetchAlunos, fetchAtividades]);

    const handleAdd = () => {
        setEditMode(false);
        setCurrentAtividadeId(null);
        form.resetFields();
        setSelectedSerieId(null);
        setIsModalVisible(true);
    };

    const handleEdit = (atividade: Atividade) => {
        setEditMode(true);
        setCurrentAtividadeId(atividade.id);
        const serieId = atividade.aluno?.serieId || null;
        setSelectedSerieId(serieId);
        
        form.setFieldsValue({
            ...atividade,
            serieId: serieId, 
            dataInicioAtividade: atividade.dataInicioAtividade ? moment(atividade.dataInicioAtividade) : null,
            dataFimAtividade: atividade.dataFimAtividade ? moment(atividade.dataFimAtividade) : null,
            arquivoAtividade: atividade.arquivoAtividade ? [{
                uid: '-1',
                name: atividade.arquivoAtividade.split('/').pop(), 
                status: 'done',
                url: atividade.arquivoAtividade, 
                response: { databasePath: atividade.arquivoAtividade }
            }] : [],
        });
        setIsModalVisible(true);
    };

    const handleCancel = () => {
        setIsModalVisible(false);
        form.resetFields();
    };

    const handleDelete = async (id: number) => {
        setLoading(true);
        try {
            const response = await fetch(`${ATIVIDADES_API_URL}?id=${id}`, {
                method: 'DELETE',
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || 'Falha ao deletar atividade.');
            }

            message.success('Atividade removida com sucesso!');
            fetchAtividades();
        } catch (err: any) {
            message.error(err.message);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async (values: any) => {
        setLoading(true);
        
        const dataToSend = {
            ...values,
            serieId: undefined, 
            dataInicioAtividade: values.dataInicioAtividade?.toISOString(),
            dataFimAtividade: values.dataFimAtividade?.toISOString(),
            notaAtividade: values.notaAtividade,
            notaCorrigida: values.notaCorrigida !== undefined && values.notaCorrigida !== null ? values.notaCorrigida : null,
            arquivoAtividade: Array.isArray(values.arquivoAtividade) && values.arquivoAtividade.length > 0
                ? values.arquivoAtividade[0].response?.databasePath || values.arquivoAtividade[0].url
                : null,
        };

        try {
            let response: Response;
            let url = ATIVIDADES_API_URL;
            let method = 'POST';

            if (editMode && currentAtividadeId) {
                url = `${ATIVIDADES_API_URL}?id=${currentAtividadeId}`;
                method = 'PUT';
            }

            response = await fetch(url, {
                method: method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(dataToSend),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || `Falha ao ${editMode ? 'atualizar' : 'cadastrar'} atividade.`);
            }

            message.success(`Atividade ${editMode ? 'atualizada' : 'cadastrada'} com sucesso!`);
            handleCancel();
            fetchAtividades();

        } catch (err: any) {
            message.error(err.message);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };
    
    const handlePreview = (filePath: string) => {
        let filename = filePath;
        
        if (filePath.startsWith('/uploads/')) {
            filename = filePath.replace('/uploads/', '');
        } else if (filePath.includes('/')) {
            filename = filePath.split('/').pop() || filePath;
        }
        
        const fileExtension = filename.substring(filename.lastIndexOf('.')).toLowerCase();
        
        if (fileExtension === '.doc' || fileExtension === '.docx') {
            message.info('Arquivos Word não podem ser visualizados. Iniciando download...');
            handleDownload(filePath);
            return;
        }
        
        const previewUrl = `${API_BASE_URL}/preview?filename=${encodeURIComponent(filename)}`;
        
        setPreviewFileUrl(previewUrl);
        setPreviewFileName(filename);
        setIframeError(false);
        setPreviewModalVisible(true);
    };

    const handleDownload = (filePath: string) => {
        let filename = filePath;
        if (filePath.startsWith('/uploads/')) {
            filename = filePath.replace('/uploads/', '');
        } else if (filePath.includes('/')) {
            filename = filePath.split('/').pop() || filePath;
        }
        
        const downloadUrl = `${API_BASE_URL}/preview?filename=${encodeURIComponent(filename)}`;
        window.open(downloadUrl, '_blank');
    };

    const normFile = (e: any) => {
        if (Array.isArray(e)) {
            return e;
        }
        return e && e.fileList;
    };

    const handleUploadChange = ({ file, fileList }: { file: UploadFile, fileList: UploadFile[] }) => {
        if (file.status === 'done' && file.response && file.response.databasePath) {
            form.setFieldsValue({
                arquivoAtividade: [{
                    ...file,
                    response: file.response,
                    url: file.response.databasePath
                }],
            });
            message.success(`${file.name} enviado com sucesso.`);
            return [{
                ...file,
                response: file.response,
                url: file.response.databasePath
            }];
        }
        if (file.status === 'removed') {
            form.setFieldsValue({ arquivoAtividade: [] });
            return [];
        }
        if (file.status === 'error') {
            message.error(`${file.name} falhou. Motivo: ${file.response?.message || 'Erro de servidor'}`);
        }
        return fileList.slice(-1); 
    };

    const getSerieName = useCallback((serieId: number) => {
        return series.find(s => s.id === serieId)?.nomeDaSerie || 'Série Desconhecida';
    }, [series]);

    const filteredAtividades = useMemo(() => {
        if (filterSerieId === 'all' || !filterSerieId) {
            return atividades.map(atividade => ({
                ...atividade,
                nomeDaSerie: getSerieName(atividade.aluno?.serieId || -1)
            }));
        }
        
        const idToFilter = Number(filterSerieId);

        return atividades
            .filter(atividade => atividade.aluno?.serieId === idToFilter)
            .map(atividade => ({
                ...atividade,
                nomeDaSerie: getSerieName(atividade.aluno?.serieId || -1)
            }));
    }, [atividades, filterSerieId, getSerieName]);

    const filteredAlunosForModal = useMemo(() => {
        if (!selectedSerieId) {
            return [];
        }
        return alunos.filter(aluno => aluno.serieId === selectedSerieId);
    }, [alunos, selectedSerieId]);

    const columns: ColumnType<Atividade & { nomeDaSerie: string }>[] = [
        {
            title: 'ID',
            dataIndex: 'id',
            key: 'id',
            width: 70,
            sorter: (a, b) => a.id - b.id,
        },
        {
            title: 'Atividade',
            dataIndex: 'nomeAtividade',
            key: 'nomeAtividade',
            width: 200,
            sorter: (a, b) => a.nomeAtividade.localeCompare(b.nomeAtividade),
        },
        {
            title: 'Série',
            dataIndex: 'nomeDaSerie',
            key: 'nomeDaSerie',
            width: 150,
            sorter: (a, b) => a.nomeDaSerie.localeCompare(b.nomeDaSerie),
        },
        {
            title: 'Aluno',
            dataIndex: ['aluno', 'nomeAluno'], 
            key: 'nomeAluno',
            width: 150,
            render: (text, record) => record.aluno?.nomeAluno,
            sorter: (a, b) => (a.aluno?.nomeAluno || '').localeCompare(b.aluno?.nomeAluno || ''),
        },
        {
            title: 'Entrega',
            dataIndex: 'dataFimAtividade',
            key: 'dataFimAtividade',
            width: 130,
            render: (text) => moment(text).format('DD/MM/YYYY'),
            sorter: (a, b) => moment(a.dataFimAtividade).valueOf() - moment(b.dataFimAtividade).valueOf(),
        },
        {
            title: 'Nota (Prev)',
            dataIndex: 'notaAtividade',
            key: 'notaAtividade',
            width: 90,
        },
        {
            title: 'Nota (Final)',
            dataIndex: 'notaCorrigida',
            key: 'notaCorrigida',
            width: 90,
            render: (text) => text === null ? '-' : text,
        },
        {
            title: 'Observação',
            dataIndex: 'observacao',
            key: 'observacao',
            ellipsis: true,
        },
        {
            title: 'Ações',
            key: 'acoes',
            width: 180,
            render: (_, record) => (
                <Space size="small">
                    <Tooltip title="Editar">
                        <Button 
                            icon={<EditOutlined />}
                            onClick={() => handleEdit(record as Atividade)}
                            type="primary"
                            size="small"
                        />
                    </Tooltip>

                    {record.arquivoAtividade ? (
                        <>
                            {record.arquivoAtividade.toLowerCase().endsWith('.pdf') ? (
                                <Tooltip title="Visualizar PDF">
                                    <Button 
                                        icon={<EyeOutlined />}
                                        onClick={() => handlePreview(record.arquivoAtividade!)}
                                        type="default"
                                        size="small"
                                    />
                                </Tooltip>
                            ) : 
                            <Tooltip title="Baixar Arquivo">
                                <Button 
                                    icon={<DownloadOutlined />}
                                    onClick={() => handleDownload(record.arquivoAtividade!)}
                                    type="dashed"
                                    size="small"
                                />
                            </Tooltip>}
                        </>
                    ) : (
                        <Tooltip title="Sem Arquivo">
                            <Button 
                                icon={<FileTextOutlined />}
                                disabled
                                size="small"
                            />
                        </Tooltip>
                    )}

                    <Popconfirm
                        title="Deletar esta atividade?"
                        onConfirm={() => handleDelete(record.id)}
                        okText="Sim"
                        cancelText="Não"
                    >
                        <Tooltip title="Deletar">
                            <Button icon={<DeleteOutlined />} danger size="small" />
                        </Tooltip>
                    </Popconfirm>
                </Space>
            ),
        },
    ];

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
                            <button onClick={() => handleNavigation('/series')} className={secondaryButtonClass}>
                                Séries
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

    return (
        
        <div className="p-6 pt-24 bg-gray-50 min-h-screen">
            <NavBar />
            
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-3xl font-bold text-gray-800 flex items-center">
                    <CalendarOutlined className="mr-3 text-indigo-600" />
                    Gestão de Atividades
                </h1>
                <Button 
                    type="primary" 
                    icon={<PlusOutlined />} 
                    onClick={handleAdd}
                    size="large"
                    className="bg-indigo-600 hover:bg-indigo-700"
                >
                    Nova Atividade
                </Button>
            </div>
            
            <Card className="shadow-lg rounded-xl mb-4 p-4">
                <div className='flex items-center gap-4'>
                    <span className="font-semibold text-gray-700">Filtrar por Série:</span>
                    <Select
                        placeholder="Todas as Séries"
                        style={{ width: 250 }}
                        allowClear
                        value={filterSerieId}
                        onChange={(value) => setFilterSerieId(value || 'all')}
                        showSearch
                        optionFilterProp="children"
                    >
                        <Option value="all">Todas as Séries</Option>
                        {series.map(serie => (
                            <Option key={serie.id} value={serie.id}>
                                {serie.nomeDaSerie}
                            </Option>
                        ))}
                    </Select>
                    {filterSerieId !== 'all' && (
                        <Button onClick={() => setFilterSerieId('all')} type="link">
                            Limpar Filtro
                        </Button>
                    )}
                </div>
            </Card>

            {error && (
                <Alert
                    message="Erro ao carregar dados"
                    description={error}
                    type="error"
                    showIcon
                    closable
                    onClose={() => setError(null)}
                    className="mb-4"
                />
            )}

            <Card className="shadow-lg rounded-xl">
                <Table
                    columns={columns}
                    dataSource={filteredAtividades}
                    rowKey="id"
                    loading={loading}
                    pagination={{ pageSize: 10 }}
                    locale={{ emptyText: <Empty description="Nenhuma atividade encontrada" /> }}
                    bordered
                />
            </Card>

            <Modal
                title={editMode ? 'Editar Atividade' : 'Nova Atividade'}
                open={isModalVisible}
                onCancel={handleCancel}
                footer={null}
                centered
                width={700}
                destroyOnClose
            >
                <Form
                    form={form}
                    layout="vertical"
                    onFinish={handleSave}
                    initialValues={{ 
                        notaAtividade: 0, 
                        observacao: '', 
                        notaCorrigida: null,
                        arquivoAtividade: null
                    }}
                >
                    <Form.Item
                        name="serieId"
                        label="Série"
                        rules={[{ required: true, message: 'Selecione a série!' }]}
                    >
                        <Select
                            placeholder="Selecione a série"
                            showSearch
                            optionFilterProp="children"
                            onChange={(value: number) => {
                                setSelectedSerieId(value);
                                form.setFieldsValue({ alunoId: undefined });
                            }}
                        >
                            {series.map(serie => (
                                <Option key={serie.id} value={serie.id}>
                                    {serie.nomeDaSerie}
                                </Option>
                            ))}
                        </Select>
                    </Form.Item>

                    <Form.Item
                        name="alunoId"
                        label="Aluno"
                        rules={[{ required: true, message: 'Selecione o aluno!' }]}
                    >
                        <Select
                            placeholder={selectedSerieId ? "Selecione o aluno" : "Selecione a série primeiro"}
                            showSearch
                            optionFilterProp="children"
                            disabled={!selectedSerieId || filteredAlunosForModal.length === 0}
                        >
                            {filteredAlunosForModal.map(aluno => (
                                <Option key={aluno.id} value={aluno.id}>
                                    {aluno.nomeAluno}
                                </Option>
                            ))}
                        </Select>
                    </Form.Item>

                    <Form.Item
                        name="nomeAtividade"
                        label="Nome da Atividade"
                        rules={[{ required: true, message: 'Digite o nome!' }]}
                    >
                        <Input placeholder="Ex: Pesquisa sobre o Brasil Colonial" />
                    </Form.Item>

                    <div className="grid grid-cols-2 gap-4">
                        <Form.Item
                            name="notaAtividade"
                            label="Nota Prevista"
                            rules={[{ required: true, message: 'Defina a nota!' }]}
                        >
                            <InputNumber 
                                min={0} 
                                max={10} 
                                step={0.5} 
                                placeholder="0.0 a 10.0" 
                                className="w-full"
                            />
                        </Form.Item>
                        
                        <Form.Item
                            name="notaCorrigida"
                            label="Nota Corrigida"
                        >
                            <InputNumber 
                                min={0} 
                                max={10} 
                                step={0.5} 
                                placeholder="Opcional" 
                                className="w-full"
                            />
                        </Form.Item>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <Form.Item
                            name="dataInicioAtividade"
                            label="Data de Início"
                            rules={[{ required: true, message: 'Informe a data!' }]}
                        >
                            <DatePicker format="DD/MM/YYYY" placeholder="Data de Início" className="w-full" />
                        </Form.Item>

                        <Form.Item
                            name="dataFimAtividade"
                            label="Data de Entrega"
                            rules={[{ required: true, message: 'Informe a data!' }]}
                        >
                            <DatePicker format="DD/MM/YYYY" placeholder="Data de Entrega" className="w-full" />
                        </Form.Item>
                    </div>

                    <Form.Item
                        name="arquivoAtividade"
                        label="Anexo (.pdf, .doc, .docx)"
                        valuePropName="fileList"
                        getValueFromEvent={normFile}
                    >
                        <Upload 
                            name="file" 
                            action={UPLOAD_API_PATH}
                            listType="text"
                            maxCount={1}
                            onChange={handleUploadChange}
                            beforeUpload={(file) => {
                                const allowedExtensions = ['.pdf', '.doc', '.docx'];
                                const fileExtension = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();
                                const isAllowedType = allowedExtensions.includes(fileExtension);
                                const isLt5M = file.size / 1024 / 1024 < 5;
                                
                                if (!isAllowedType) message.error('Apenas PDF, DOC ou DOCX!');
                                if (!isLt5M) message.error('Arquivo deve ser menor que 5MB!');
                                
                                return isAllowedType && isLt5M || Upload.LIST_IGNORE;
                            }}
                        >
                            {form.getFieldValue('arquivoAtividade') && form.getFieldValue('arquivoAtividade').length > 0 ? (
                                <Button 
                                    icon={<CloseCircleOutlined />} 
                                    danger 
                                    onClick={(e) => {
                                        e.preventDefault(); 
                                        e.stopPropagation();
                                        form.setFieldsValue({ arquivoAtividade: [] });
                                    }}
                                >
                                    Remover Arquivo
                                </Button>
                            ) : (
                                <Button icon={<UploadOutlined />}>Enviar Arquivo</Button>
                            )}
                        </Upload>
                    </Form.Item>

                    <Form.Item
                        name="observacao"
                        label="Observação"
                    >
                        <TextArea rows={4} placeholder="Notas adicionais" />
                    </Form.Item>

                    <Form.Item>
                        <Button 
                            type="primary" 
                            htmlType="submit"
                            loading={loading}
                            className="w-full bg-indigo-600 hover:bg-indigo-700"
                            size="large"
                        >
                            {editMode ? 'Salvar Alterações' : 'Cadastrar'}
                        </Button>
                    </Form.Item>
                </Form>
            </Modal>
            
            <Modal
                title={<span>Visualizar: {previewFileName}</span>}
                open={previewModalVisible}
                onCancel={() => {
                    setPreviewModalVisible(false);
                    setPreviewFileUrl('');
                    setPreviewFileName('');
                    setIframeError(false);
                }}
                footer={[
                    <Button key="download" type="primary" onClick={() => window.open(previewFileUrl, '_blank')}>
                        Baixar Arquivo
                    </Button>,
                    <Button key="close" onClick={() => setPreviewModalVisible(false)}>
                        Fechar
                    </Button>
                ]}
                centered
                width={900}
                bodyStyle={{ height: '75vh', padding: 0 }}
            >
                {iframeError ? (
                    <div className="flex flex-col items-center justify-center h-full p-8">
                        <FileTextOutlined className="text-6xl text-gray-300 mb-4" />
                        <h3 className="text-lg font-semibold mb-2">Não foi possível visualizar</h3>
                        <p className="text-gray-500 mb-4">Use o botão de download</p>
                        <Button type="primary" onClick={() => window.open(previewFileUrl, '_blank')}>
                            Baixar Arquivo
                        </Button>
                    </div>
                ) : previewFileUrl ? (
                    <iframe
                        src={previewFileUrl}
                        title="Preview"
                        style={{ width: '100%', height: '100%', border: 'none' }}
                        onError={() => setIframeError(true)}
                    />
                ) : (
                    <div className="flex items-center justify-center h-full">
                        <p>Carregando...</p>
                    </div>
                )}
            </Modal>
        </div>
    );
};

export default AtividadesPage;