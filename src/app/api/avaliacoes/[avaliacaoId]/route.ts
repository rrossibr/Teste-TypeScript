import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { AvaliacaoFinal } from '@prisma/client'; 


interface RouteParams {
    avaliacaoId: string;
}

interface RouteContext {
    params: RouteParams;
}

type ValidationResult = { 
    avaliacaoId: number; 
    avaliacao: AvaliacaoFinal 
} | { 
    error: string; 
    status: number 
};



async function getValidatedAvaliacaoId(params: RouteParams): Promise<ValidationResult> {
    const avaliacaoId = parseInt(params.avaliacaoId);

    if (isNaN(avaliacaoId)) {
        return { error: 'ID da Avaliação inválido.', status: 400 };
    }

    const avaliacao = await prisma.avaliacaoFinal.findUnique({
        where: { id: avaliacaoId },
    });

    if (!avaliacao) {
        return { error: 'Avaliação Final não encontrada.', status: 404 };
    }

    return { avaliacaoId, avaliacao };
}

export async function GET(request: Request, { params }: RouteContext) {
    const validation = await getValidatedAvaliacaoId(params);
    
    if ('error' in validation) {
        return NextResponse.json({ message: validation.error }, { status: validation.status });
    }
    
    
    const avaliacaoComRelacoes = await prisma.avaliacaoFinal.findUnique({
        where: { id: validation.avaliacaoId },
        include: {
            aluno: { select: { nomeAluno: true } },
            serie: { select: { nomeDaSerie: true } }
        }
    });

    return NextResponse.json(
        { avaliacao: avaliacaoComRelacoes },
        { status: 200 }
    );
}

export async function PATCH(request: Request, { params }: RouteContext) {
    const validation = await getValidatedAvaliacaoId(params);
    
    if ('error' in validation) {
        return NextResponse.json({ message: validation.error }, { status: validation.status });
    }
    
    const { avaliacaoId } = validation;
    
    try {
        const dataToUpdate = await request.json();

        
        if (dataToUpdate.dataAvaliacao) {
            dataToUpdate.dataAvaliacao = new Date(dataToUpdate.dataAvaliacao);
        }

        const updatedAvaliacao = await prisma.avaliacaoFinal.update({
            where: { id: avaliacaoId },
            data: dataToUpdate,
        });

        return NextResponse.json(
            { message: 'Avaliação Final atualizada com sucesso!', avaliacao: updatedAvaliacao },
            { status: 200 }
        );
    } catch (error) {
        console.error('Erro ao atualizar Avaliação Final:', error);
        return NextResponse.json(
            { message: 'Erro interno do servidor ao atualizar a Avaliação Final.' },
            { status: 500 }
        );
    }
}


export async function DELETE(request: Request, { params }: RouteContext) {
    const validation = await getValidatedAvaliacaoId(params);
    
    if ('error' in validation) {
        return NextResponse.json({ message: validation.error }, { status: validation.status });
    }
    
    const { avaliacaoId } = validation;

    try {
        await prisma.avaliacaoFinal.delete({
            where: { id: avaliacaoId },
        });

        return NextResponse.json(
            { message: 'Avaliação Final removida com sucesso.' },
            { status: 200 }
        );
    } catch (error) {
        console.error('Erro ao deletar Avaliação Final:', error);
        return NextResponse.json(
            { message: 'Erro interno do servidor ao remover a Avaliação Final.' },
            { status: 500 }
        );
    }
}
