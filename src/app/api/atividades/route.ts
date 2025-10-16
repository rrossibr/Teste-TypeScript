
import { NextResponse, NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { Prisma } from '@prisma/client';


interface AtividadeRequestData {
    nomeAtividade: string;
    notaAtividade: number;
    dataInicioAtividade: string; 
    dataFimAtividade: string;    
    observacao: string;
    arquivoAtividade?: string; 
    alunoId: number;           
    notaCorrigida?: number | null; 
}

export async function POST(request: Request) {
    try {
        const data = (await request.json()) as AtividadeRequestData; 
        const { 
            alunoId, 
            notaAtividade, 
            dataInicioAtividade, 
            dataFimAtividade, 
            ...rest 
        } = data;

        if (!alunoId || !rest.nomeAtividade || notaAtividade === undefined || !dataInicioAtividade || !dataFimAtividade) {
            return NextResponse.json(
                { message: 'Campos obrigatórios não fornecidos (alunoId, nome, nota, datas).' },
                { status: 400 }
            );
        }

       
        const aluno = await prisma.aluno.findUnique({
            where: { id: alunoId },
        });

        if (!aluno) {
            return NextResponse.json(
                { message: `Aluno com ID ${alunoId} não encontrado.` },
                { status: 404 }
            );
        }

        
        const novaAtividade = await prisma.atividade.create({
            data: {
                ...rest,
                alunoId,
                notaAtividade,
                dataInicioAtividade: new Date(dataInicioAtividade),
                dataFimAtividade: new Date(dataFimAtividade),
            },
            include: {
                aluno: {
                    select: { nomeAluno: true }
                }
            }
        });

        return NextResponse.json(
            { message: 'Atividade cadastrada com sucesso!', atividade: novaAtividade },
            { status: 201 }
        );

    } catch (error) {
        console.error('Erro ao cadastrar atividade:', error);
        return NextResponse.json(
            { message: 'Erro interno do servidor ao tentar cadastrar a atividade.' },
            { status: 500 }
        );
    }
}


export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const alunoIdParam = searchParams.get('alunoId');
        const idParam = searchParams.get('id');

        if (idParam) {
            
            const atividadeId = parseInt(idParam);
            if (isNaN(atividadeId)) {
                return NextResponse.json({ message: 'Parâmetro ID inválido.' }, { status: 400 });
            }

            const atividade = await prisma.atividade.findUnique({
                where: { id: atividadeId },
                include: {
                    aluno: {
                        select: { id: true, nomeAluno: true, serieId: true }
                    }
                }
            });

            if (!atividade) {
                return NextResponse.json({ message: 'Atividade não encontrada.' }, { status: 404 });
            }

            return NextResponse.json({ atividade });

        } else {
           
            const whereClause: { alunoId?: number } = {};
    
            if (alunoIdParam) {
                const alunoId = parseInt(alunoIdParam);
                if (!isNaN(alunoId)) {
                    whereClause.alunoId = alunoId;
                } else {
                    return NextResponse.json(
                        { message: 'Parâmetro alunoId inválido.' },
                        { status: 400 }
                    );
                }
            }
    
            const atividades = await prisma.atividade.findMany({
                where: whereClause,
                include: {
                    aluno: {
                        select: { nomeAluno: true, serieId: true } 
                    }
                },
                orderBy: { dataInicioAtividade: 'desc' }
            });
    
            return NextResponse.json(
                { atividades, count: atividades.length },
                { status: 200 }
            );
        }

    } catch (error) {
        console.error('Erro ao listar atividades:', error);
        return NextResponse.json(
            { message: 'Erro interno do servidor ao listar atividades.' },
            { status: 500 }
        );
    }
}

export async function PUT(request: NextRequest) {
    const { searchParams } = new URL(request.url);
    const idParam = searchParams.get('id');

    if (!idParam) {
        return NextResponse.json({ message: 'ID da atividade é obrigatório para atualização.' }, { status: 400 });
    }

    try {
        const atividadeId = parseInt(idParam);
        const body = await request.json();

        const updateData: { [key: string]: any } = {};

        if (body.nomeAtividade !== undefined) updateData.nomeAtividade = body.nomeAtividade;
        if (body.notaAtividade !== undefined) updateData.notaAtividade = parseFloat(body.notaAtividade);
        
        
        if (body.notaCorrigida !== undefined) {
            const nota = body.notaCorrigida === null || body.notaCorrigida === "" 
                ? null 
                : parseFloat(body.notaCorrigida);
                
            updateData.notaCorrigida = nota;
        }

        if (body.dataInicioAtividade !== undefined) updateData.dataInicioAtividade = new Date(body.dataInicioAtividade);
        if (body.dataFimAtividade !== undefined) updateData.dataFimAtividade = new Date(body.dataFimAtividade);
        if (body.observacao !== undefined) updateData.observacao = body.observacao;
        if (body.arquivoAtividade !== undefined) updateData.arquivoAtividade = body.arquivoAtividade;
        if (body.alunoId !== undefined) updateData.alunoId = parseInt(body.alunoId);

        if (Object.keys(updateData).length === 0) {
            return NextResponse.json({ message: 'Nenhum dado válido para atualização fornecido.' }, { status: 400 });
        }

        const updatedAtividade = await prisma.atividade.update({
            where: { id: atividadeId },
            data: updateData,
            include: {
                aluno: {
                    select: { nomeAluno: true }
                }
            }
        });

        return NextResponse.json({ 
            message: 'Atividade atualizada com sucesso!',
            atividade: updatedAtividade
        });

    } catch (error) {
        console.error('Erro no PUT de Atividade:', error);

        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
            return NextResponse.json({ message: 'Atividade não encontrada para atualização.' }, { status: 404 });
        }

        return NextResponse.json({ message: 'Erro ao atualizar atividade.' }, { status: 500 });
    }
}

export async function DELETE(request: NextRequest) {
    const { searchParams } = new URL(request.url);
    const idParam = searchParams.get('id');

    if (!idParam) {
        return NextResponse.json({ message: 'ID da atividade é obrigatório para exclusão.' }, { status: 400 });
    }

    try {
        const atividadeId = parseInt(idParam);
        
        await prisma.atividade.delete({
            where: { id: atividadeId },
        });

        return NextResponse.json({ message: 'Atividade excluída com sucesso!' });

    } catch (error) {
        console.error('Erro no DELETE de Atividade:', error);

        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
            return NextResponse.json({ message: 'Atividade não encontrada para exclusão.' }, { status: 404 });
        }

        return NextResponse.json({ message: 'Erro ao excluir atividade.' }, { status: 500 });
    }
}