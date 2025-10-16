import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { Atividade } from '@prisma/client'; 


interface RouteParams {
    atividadeId: string;
}

interface RouteContext {
    params: RouteParams;
}

type ValidationResult = { 
    atividadeId: number; 
    atividade: Atividade 
} | { 
    error: string; 
    status: number 
};


async function getValidatedAtividadeId(params: RouteParams): Promise<ValidationResult> {
    const atividadeId = parseInt(params.atividadeId);

    if (isNaN(atividadeId)) {
        return { error: 'ID da atividade inválido.', status: 400 };
    }

    const atividade = await prisma.atividade.findUnique({
        where: { id: atividadeId },
    });

    if (!atividade) {
        return { error: 'Atividade não encontrada.', status: 404 };
    }

    return { atividadeId, atividade };
}


export async function GET(request: Request, { params }: RouteContext) {
    const validation = await getValidatedAtividadeId(params);
    
    if ('error' in validation) {
        return NextResponse.json({ message: validation.error }, { status: validation.status });
    }
    
    return NextResponse.json(
        { atividade: validation.atividade },
        { status: 200 }
    );
}

export async function PATCH(request: Request, { params }: RouteContext) {
    const validation = await getValidatedAtividadeId(params);
    
    if ('error' in validation) {
        return NextResponse.json({ message: validation.error }, { status: validation.status });
    }
    
    const { atividadeId } = validation;
    
    try {
        const dataToUpdate = await request.json();

        
        if (dataToUpdate.dataInicioAtividade) {
            dataToUpdate.dataInicioAtividade = new Date(dataToUpdate.dataInicioAtividade);
        }
        if (dataToUpdate.dataFimAtividade) {
            dataToUpdate.dataFimAtividade = new Date(dataToUpdate.dataFimAtividade);
        }

        const updatedAtividade = await prisma.atividade.update({
            where: { id: atividadeId },
            data: dataToUpdate,
        });

        return NextResponse.json(
            { message: 'Atividade atualizada com sucesso!', atividade: updatedAtividade },
            { status: 200 }
        );
    } catch (error) {
        console.error('Erro ao atualizar atividade:', error);
        return NextResponse.json(
            { message: 'Erro interno do servidor ao atualizar a atividade.' },
            { status: 500 }
        );
    }
}


export async function DELETE(request: Request, { params }: RouteContext) {
  
    const validation = await getValidatedAtividadeId(params);
    
    if ('error' in validation) {
        return NextResponse.json({ message: validation.error }, { status: validation.status });
    }
    
    const { atividadeId } = validation;

    try {

        await prisma.atividade.delete({
            where: { id: atividadeId },
        });


        return NextResponse.json(
            { message: 'Atividade removida com sucesso.' },
            { status: 200 }
        );
    } catch (error) {
        console.error('Erro ao deletar atividade:', error);
        return NextResponse.json(
            { message: 'Erro interno do servidor ao remover a atividade.' },
            { status: 500 }
        );
    }
}
