import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

interface PlanoAulaRequestData {
    conteudo: string; 
    dataPlano: string; 
    serieId: number;
    arquivoPlanoDeAula?: string; 
}

function getPlanoIdFromUrl(requestUrl: string): number | null {
    try {
        const { searchParams } = new URL(requestUrl);
        const idParam = searchParams.get('id');

        if (!idParam) return null;

        const id = parseInt(idParam);
        return isNaN(id) ? null : id;
    } catch (e) {
        return null;
    }
}

export async function POST(request: Request) {
    try {
        const data = (await request.json()) as PlanoAulaRequestData;
        const { serieId, dataPlano, conteudo, arquivoPlanoDeAula } = data;

        console.log('📝 Dados recebidos no POST:', { serieId, dataPlano, conteudo, arquivoPlanoDeAula });

        if (!serieId || !conteudo || !dataPlano) {
            return NextResponse.json(
                { message: 'Campos obrigatórios (serieId, conteudo, dataPlano) não fornecidos.' },
                { status: 400 }
            );
        }

        const serie = await prisma.serie.findUnique({
            where: { id: serieId },
        });

        if (!serie) {
            return NextResponse.json(
                { message: `Série com ID ${serieId} não encontrada.` },
                { status: 404 }
            );
        }

        const novoPlano = await prisma.planodeAula.create({
            data: {
                serieId,
                anotacoes: conteudo,
                dataPlanoDeAula: new Date(dataPlano),
                arquivoPlanoDeAula: arquivoPlanoDeAula || null, // IMPORTANTE: Salva o caminho do arquivo
            },
        });

        console.log('✅ Plano criado com sucesso:', novoPlano);

        return NextResponse.json(
            { message: 'Plano de Aula cadastrado com sucesso!', plano: novoPlano },
            { status: 201 }
        );

    } catch (error) {
        console.error('❌ Erro ao cadastrar Plano de Aula:', error);
        return NextResponse.json(
            { message: 'Erro interno do servidor ao tentar cadastrar o Plano de Aula.' },
            { status: 500 }
        );
    }
}

export async function GET(request: Request) {
    try {
        const planoId = getPlanoIdFromUrl(request.url);

        if (planoId) {
            const plano = await prisma.planodeAula.findUnique({
                where: { id: planoId },
                include: {
                    serie: { select: { nomeDaSerie: true } }
                }
            });

            if (!plano) {
                return NextResponse.json(
                    { message: `Plano de Aula com ID ${planoId} não encontrado.` },
                    { status: 404 }
                );
            }

            console.log('📖 Plano encontrado:', plano);
            return NextResponse.json({ plano }, { status: 200 });

        } else {
            const planos = await prisma.planodeAula.findMany({
                include: {
                    serie: { select: { nomeDaSerie: true } }
                },
                orderBy: { dataPlanoDeAula: 'desc' }
            });

            console.log(`📚 Total de planos encontrados: ${planos.length}`);
            
            
            planos.forEach(plano => {
                console.log(`Plano ID ${plano.id}: arquivo = ${plano.arquivoPlanoDeAula || 'SEM ARQUIVO'}`);
            });

            return NextResponse.json(
                { planos },
                { status: 200 }
            );
        }

    } catch (error) {
        console.error('❌ Erro ao listar Planos de Aula:', error);
        return NextResponse.json(
            { message: 'Erro interno do servidor ao listar Planos de Aula.' },
            { status: 500 }
        );
    }
}


export async function PUT(request: Request) {
    const planoId = getPlanoIdFromUrl(request.url);

    if (!planoId) {
        return NextResponse.json(
            { message: 'ID do Plano de Aula é obrigatório para atualização (Query Param: ?id=...).' },
            { status: 400 }
        );
    }

    try {
        const dataToUpdate = await request.json();
        
        console.log('🔄 Dados recebidos no PUT:', dataToUpdate);

        const prismaData: any = {};
        
        if (dataToUpdate.dataPlano) {
            prismaData.dataPlanoDeAula = new Date(dataToUpdate.dataPlano);
        }
        if (dataToUpdate.conteudo !== undefined) {
            prismaData.anotacoes = dataToUpdate.conteudo;
        }
        if (dataToUpdate.serieId) {
            prismaData.serieId = dataToUpdate.serieId;
        }
        if (dataToUpdate.arquivoPlanoDeAula !== undefined) {
            prismaData.arquivoPlanoDeAula = dataToUpdate.arquivoPlanoDeAula || null;
        }

        console.log('🔄 Dados preparados para atualização:', prismaData);

        const updatedPlano = await prisma.planodeAula.update({
            where: { id: planoId },
            data: prismaData,
        });

        console.log('✅ Plano atualizado com sucesso:', updatedPlano);

        return NextResponse.json(
            { message: 'Plano de Aula atualizado com sucesso!', plano: updatedPlano },
            { status: 200 }
        );
    } catch (error) {
        if (error instanceof Error && (error as any).code === 'P2025') {
            return NextResponse.json(
                { message: `Plano de Aula com ID ${planoId} não encontrado.` },
                { status: 404 }
            );
        }
        console.error('❌ Erro ao atualizar Plano de Aula:', error);
        return NextResponse.json(
            { message: 'Erro interno do servidor ao atualizar o Plano de Aula.' },
            { status: 500 }
        );
    }
}

// --- Rota DELETE: Remove um Plano de Aula ---
export async function DELETE(request: Request) {
    const planoId = getPlanoIdFromUrl(request.url);

    if (!planoId) {
        return NextResponse.json(
            { message: 'ID do Plano de Aula é obrigatório para exclusão (Query Param: ?id=...).' },
            { status: 400 }
        );
    }

    try {
        await prisma.planodeAula.delete({
            where: { id: planoId },
        });

        console.log(`🗑️ Plano de Aula ID ${planoId} deletado com sucesso`);

        return NextResponse.json(
            { message: 'Plano de Aula removido com sucesso.' },
            { status: 200 }
        );
    } catch (error) {
        if (error instanceof Error && (error as any).code === 'P2025') {
            return NextResponse.json(
                { message: `Plano de Aula com ID ${planoId} não encontrado.` },
                { status: 404 }
            );
        }
        console.error('❌ Erro ao deletar Plano de Aula:', error);
        return NextResponse.json(
            { message: 'Erro interno do servidor ao remover o Plano de Aula.' },
            { status: 500 }
        );
    }
}