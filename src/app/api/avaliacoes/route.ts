
import { NextResponse, NextRequest } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();


export async function GET(request: NextRequest) {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    
    
    const alunoAtividades = searchParams.get('alunoAtividades');
    const alunoIdParam = searchParams.get('alunoId');

   
    if (alunoAtividades === 'true' && alunoIdParam) {
        try {
            const alunoId = parseInt(alunoIdParam);
            if (isNaN(alunoId)) {
                return NextResponse.json({ message: 'ID de aluno inválido.' }, { status: 400 });
            }

            
            const atividades = await prisma.atividade.findMany({
                where: {
                    alunoId: alunoId,
                    notaCorrigida: { 
                        not: null, 
                        gt: 0,    
                    }
                },
                select: {
                    id: true,
                    nomeAtividade: true,
                    notaCorrigida: true,
                    dataFimAtividade: true, 
                },
                orderBy: {
                    dataFimAtividade: 'desc',
                }
            });

            return NextResponse.json({ 
                atividades: atividades 
            });

        } catch (error) {
            console.error('Erro no GET - Busca de Atividades do Aluno:', error);
            return NextResponse.json({ message: 'Erro ao buscar atividades corrigidas do aluno.' }, { status: 500 });
        }
    }
    
    
    try {
        const selectOptions = {
            include: {
                aluno: true,
                serie: true,
            },
        };

        if (id) {
            const avaliacaoId = parseInt(id);
            if (isNaN(avaliacaoId)) {
                return NextResponse.json({ message: 'ID inválido.' }, { status: 400 });
            }

            const avaliacao = await prisma.avaliacaoFinal.findUnique({
                where: { id: avaliacaoId },
                ...selectOptions,
            });

            if (!avaliacao) {
                return NextResponse.json({ message: 'Avaliação final não encontrada.' }, { status: 404 });
            }

            return NextResponse.json({ avaliacao });
        } else {
            const avaliacoes = await prisma.avaliacaoFinal.findMany({
                ...selectOptions,
                orderBy: {
                    dataAvaliacao: 'desc',
                },
            });

            return NextResponse.json({ avaliacoes });
        }
    } catch (error) {
        console.error('Erro no GET de AvaliacaoFinal:', error);
        return NextResponse.json({ message: 'Erro ao buscar avaliações finais no banco de dados.' }, { status: 500 });
    }
}

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        
        let { serieId, alunoId, mediaAtividade, resumoAtividades, dataAvaliacao } = body; 
        
        serieId = Number(serieId);
        alunoId = Number(alunoId);
        
        mediaAtividade = Number(mediaAtividade);

        
        if (!serieId || !alunoId || resumoAtividades === undefined || !dataAvaliacao || isNaN(mediaAtividade)) {
            return NextResponse.json({ message: 'Dados incompletos ou inválidos. Média da atividade é obrigatória.' }, { status: 400 });
        }
        
       
        if (mediaAtividade === 0) {
            return NextResponse.json({ message: 'A média da atividade deve ser maior que zero para criar uma avaliação.' }, { status: 400 });
        }
        

        const newAvaliacao = await prisma.avaliacaoFinal.create({
            data: {
                serieId: serieId,
                alunoId: alunoId,
                mediaAtividade: mediaAtividade, 
                resumoAtividades: resumoAtividades,
                dataAvaliacao: new Date(dataAvaliacao), 
            },
            include: {
                aluno: true,
                serie: true,
            },
        });

        return NextResponse.json({ 
            message: 'Avaliação final criada com sucesso!',
            avaliacao: newAvaliacao
        }, { status: 201 });

    } catch (error: any) {
        if (error.code === 'P2002') {
            return NextResponse.json({ message: 'Já existe uma avaliação final registrada para este aluno nesta série.' }, { status: 409 });
        }
        
        console.error('Erro no POST de AvaliacaoFinal:', error);
        return NextResponse.json({ message: 'Erro ao criar avaliação final.', details: error.message }, { status: 500 });
    }
}

export async function PUT(request: NextRequest) {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
        return NextResponse.json({ message: 'ID da avaliação é obrigatório para atualização.' }, { status: 400 });
    }

    try {
        const avaliacaoId = parseInt(id);
        if (isNaN(avaliacaoId)) {
            return NextResponse.json({ message: 'ID inválido.' }, { status: 400 });
        }

        const body = await request.json();
        const updateData: { [key: string]: any } = {};
        
       
        if (body.mediaAtividade === undefined || isNaN(Number(body.mediaAtividade))) {
            return NextResponse.json({ message: 'Média da atividade é obrigatória para a atualização.' }, { status: 400 });
        }
        
        const mediaEnviada = Number(body.mediaAtividade);
        
        if (mediaEnviada === 0) {
            return NextResponse.json({ message: 'A média da atividade deve ser maior que zero para atualizar a avaliação.' }, { status: 400 });
        }
        
       
        updateData.mediaAtividade = mediaEnviada; 
        
        if (body.alunoId) updateData.alunoId = Number(body.alunoId);
        if (body.serieId) updateData.serieId = Number(body.serieId);
        if (body.resumoAtividades) updateData.resumoAtividades = body.resumoAtividades;
        if (body.dataAvaliacao) updateData.dataAvaliacao = new Date(body.dataAvaliacao);
        

        const updatedAvaliacao = await prisma.avaliacaoFinal.update({
            where: { id: avaliacaoId },
            data: updateData,
            include: {
                aluno: true,
                serie: true,
            },
        });

        return NextResponse.json({ 
            message: 'Avaliação final atualizada com sucesso!',
            avaliacao: updatedAvaliacao
        });

    } catch (error: any) {
        if (error.code === 'P2025') {
            return NextResponse.json({ message: 'Avaliação final não encontrada para atualização.' }, { status: 404 });
        }
        if (error.code === 'P2002') {
            return NextResponse.json({ message: 'A combinação de Aluno/Série já está registrada em outra avaliação.' }, { status: 409 });
        }
        
        console.error('Erro no PUT de AvaliacaoFinal:', error);
        return NextResponse.json({ message: 'Erro ao atualizar avaliação final.' }, { status: 500 });
    }
}


export async function DELETE(request: NextRequest) {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
        return NextResponse.json({ message: 'ID da avaliação é obrigatório para exclusão.' }, { status: 400 });
    }

    try {
        const avaliacaoId = parseInt(id);
        if (isNaN(avaliacaoId)) {
            return NextResponse.json({ message: 'ID inválido.' }, { status: 400 });
        }

        await prisma.avaliacaoFinal.delete({
            where: { id: avaliacaoId },
        });

        return NextResponse.json({ message: 'Avaliação final excluída com sucesso!' });

    } catch (error: any) {
        if (error.code === 'P2025') {
            return NextResponse.json({ message: 'Avaliação final não encontrada para exclusão.' }, { status: 404 });
        }

        console.error('Erro no DELETE de AvaliacaoFinal:', error);
        return NextResponse.json({ message: 'Erro ao excluir avaliação final.' }, { status: 500 });
    }
}