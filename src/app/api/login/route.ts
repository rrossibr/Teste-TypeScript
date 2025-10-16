
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma'; 
import bcrypt from 'bcryptjs'; 

interface LoginRequestData {
  usuario: string;
  senha: string;
}

export async function POST(request: Request) {
  try {
    const { usuario, senha } = (await request.json()) as LoginRequestData;

    if (!usuario || !senha) {
      return NextResponse.json(
        { message: 'Usuário e senha são obrigatórios.' },
        { status: 400 }
      );
    }

    
    const user = await prisma.user.findUnique({
        where: { usuario },
    });

    if (!user) {
      return NextResponse.json(
        { message: 'Usuário ou senha inválidos.' },
        { status: 401 }
      );
    }

    const isPasswordValid = await bcrypt.compare(senha, user.senhaHash);

    if (isPasswordValid) {

      return NextResponse.json(
        { 
          message: 'Login realizado com sucesso!',
          usuario: user.usuario,
        },
        { status: 200 }
      );
    } else {

      return NextResponse.json(
        { message: 'Usuário ou senha inválidos.' },
        { status: 401 }
      );
    }
  } catch (error) {
    console.error('Erro no processamento do login:', error);
    return NextResponse.json(
      { message: 'Erro interno do servidor.' },
      { status: 500 }
    );
  }
}