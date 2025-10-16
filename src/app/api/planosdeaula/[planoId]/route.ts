import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { PlanodeAula } from '@prisma/client'; 


interface RouteParams {
    planoId: string;
}

interface RouteContext {
    params: RouteParams;
}

type ValidationResult = { 
    planoId: number; 
    plano: PlanodeAula 
} | { 
    error: string; 
    status: number 
};


async function getValidatedPlanoId(params: RouteParams): Promise<ValidationResult> {
    const planoId = parseInt(params.planoId);

    if (isNaN(planoId)) {
        return { error: 'ID do Plano de Aula inválido.', status: 400 };
    }

    const plano = await prisma.planodeAula.findUnique({
        where: { id: planoId },
    });

    if (!plano) {
        return { error: 'Plano de Aula não encontrado.', status: 404 };
    }

    return { planoId, plano };
}

export async function GET(request: Request, { params }: RouteContext) {
    const validation = await getValidatedPlanoId(params);
    
    if ('error' in validation) {
        return NextResponse.json({ message: validation.error }, { status: validation.status });
    }
    
    return NextResponse.json(
        { plano: validation.plano },
        { status: 200 }
    );
}


export async function PATCH(request: Request, { params }: RouteContext) {
    const validation = await getValidatedPlanoId(params);
    
    if ('error' in validation) {
        return NextResponse.json({ message: validation.error }, { status: validation.status });
    }
    
    const { planoId } = validation;
    
    try {
        const dataToUpdate = await request.json();

        
        if (dataToUpdate.dataPlanoDeAula) {
            dataToUpdate.dataPlanoDeAula = new Date(dataToUpdate.dataPlanoDeAula);
        }

        const updatedPlano = await prisma.planodeAula.update({
            where: { id: planoId },
            data: dataToUpdate,
        });

        return NextResponse.json(
            { message: 'Plano de Aula atualizado com sucesso!', plano: updatedPlano },
            { status: 200 }
        );
    } catch (error) {
        console.error('Erro ao atualizar Plano de Aula:', error);
        return NextResponse.json(
            { message: 'Erro interno do servidor ao atualizar o Plano de Aula.' },
            { status: 500 }
        );
    }
}


export async function DELETE(request: Request, { params }: RouteContext) {
    const validation = await getValidatedPlanoId(params);
    
    if ('error' in validation) {
        return NextResponse.json({ message: validation.error }, { status: validation.status });
    }
    
    const { planoId } = validation;

    try {
        await prisma.planodeAula.delete({
            where: { id: planoId },
        });

        return NextResponse.json(
            { message: 'Plano de Aula removido com sucesso.' },
            { status: 200 }
        );
    } catch (error) {
        console.error('Erro ao deletar Plano de Aula:', error);
        return NextResponse.json(
            { message: 'Erro interno do servidor ao remover o Plano de Aula.' },
            { status: 500 }
        );
    }
}
