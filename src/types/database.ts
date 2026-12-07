export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      assistente_mensagens: {
        Row: {
          acoes: string[] | null
          criado_em: string
          foto_base64: string | null
          id: string
          papel: string
          produtos: Json | null
          texto: string
          usuario_id: string
        }
        Insert: {
          acoes?: string[] | null
          criado_em?: string
          foto_base64?: string | null
          id?: string
          papel: string
          produtos?: Json | null
          texto?: string
          usuario_id: string
        }
        Update: {
          acoes?: string[] | null
          criado_em?: string
          foto_base64?: string | null
          id?: string
          papel?: string
          produtos?: Json | null
          texto?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "assistente_mensagens_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "perfis"
            referencedColumns: ["id"]
          },
        ]
      }
      avaliacoes_app: {
        Row: {
          comentario: string | null
          criado_em: string
          estrelas: number
          id: string
          plataforma: string | null
          usuario_id: string
        }
        Insert: {
          comentario?: string | null
          criado_em?: string
          estrelas: number
          id?: string
          plataforma?: string | null
          usuario_id: string
        }
        Update: {
          comentario?: string | null
          criado_em?: string
          estrelas?: number
          id?: string
          plataforma?: string | null
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "avaliacoes_app_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "perfis"
            referencedColumns: ["id"]
          },
        ]
      }
      assistente_uso: {
        Row: {
          dia: string
          mensagens: number
          tokens_entrada: number
          tokens_saida: number
          usuario_id: string
        }
        Insert: {
          dia: string
          mensagens?: number
          tokens_entrada?: number
          tokens_saida?: number
          usuario_id: string
        }
        Update: {
          dia?: string
          mensagens?: number
          tokens_entrada?: number
          tokens_saida?: number
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "assistente_uso_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "perfis"
            referencedColumns: ["id"]
          },
        ]
      }
      banners: {
        Row: {
          ativo: boolean
          autor: string | null
          bubble_id: string | null
          conteudo: string | null
          criado_em: string
          data_envio: string | null
          foto_url: string
          id: string
          link: string | null
          ordem: number
          titulo: string | null
        }
        Insert: {
          ativo?: boolean
          autor?: string | null
          bubble_id?: string | null
          conteudo?: string | null
          criado_em?: string
          data_envio?: string | null
          foto_url: string
          id?: string
          link?: string | null
          ordem?: number
          titulo?: string | null
        }
        Update: {
          ativo?: boolean
          autor?: string | null
          bubble_id?: string | null
          conteudo?: string | null
          criado_em?: string
          data_envio?: string | null
          foto_url?: string
          id?: string
          link?: string | null
          ordem?: number
          titulo?: string | null
        }
        Relationships: []
      }
      carrinho_itens: {
        Row: {
          atualizado_em: string
          criado_em: string
          id: string
          personalizacao: string | null
          produto_id: string
          quantidade: number
          santo_id: string | null
          usuario_id: string
          variacao_id: string | null
        }
        Insert: {
          atualizado_em?: string
          criado_em?: string
          id?: string
          personalizacao?: string | null
          produto_id: string
          quantidade: number
          santo_id?: string | null
          usuario_id: string
          variacao_id?: string | null
        }
        Update: {
          atualizado_em?: string
          criado_em?: string
          id?: string
          personalizacao?: string | null
          produto_id?: string
          quantidade?: number
          santo_id?: string | null
          usuario_id?: string
          variacao_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "carrinho_itens_variacao_id_fkey"
            columns: ["variacao_id"]
            isOneToOne: false
            referencedRelation: "produto_variacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "carrinho_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "carrinho_itens_santo_id_fkey"
            columns: ["santo_id"]
            isOneToOne: false
            referencedRelation: "santos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "carrinho_itens_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "perfis"
            referencedColumns: ["id"]
          },
        ]
      }
      carrinhos_compartilhados: {
        Row: {
          criado_em: string
          criado_por: string
          id: string
          itens: Json
        }
        Insert: {
          criado_em?: string
          criado_por: string
          id?: string
          itens: Json
        }
        Update: {
          criado_em?: string
          criado_por?: string
          id?: string
          itens?: Json
        }
        Relationships: [
          {
            foreignKeyName: "carrinhos_compartilhados_criado_por_fkey"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "perfis"
            referencedColumns: ["id"]
          },
        ]
      }
      catalogos: {
        Row: {
          ativo: boolean
          atualizado_em: string
          bubble_id: string | null
          criado_em: string
          id: string
          imagem_url: string | null
          nome: string
          ordem: number
        }
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          bubble_id?: string | null
          criado_em?: string
          id?: string
          imagem_url?: string | null
          nome: string
          ordem?: number
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          bubble_id?: string | null
          criado_em?: string
          id?: string
          imagem_url?: string | null
          nome?: string
          ordem?: number
        }
        Relationships: []
      }
      categorias: {
        Row: {
          ativo: boolean
          atualizado_em: string
          bubble_id: string | null
          criado_em: string
          foto_url: string | null
          id: string
          nome: string
          ordem: number
        }
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          bubble_id?: string | null
          criado_em?: string
          foto_url?: string | null
          id?: string
          nome: string
          ordem?: number
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          bubble_id?: string | null
          criado_em?: string
          foto_url?: string | null
          id?: string
          nome?: string
          ordem?: number
        }
        Relationships: []
      }
      cupons: {
        Row: {
          ativo: boolean
          bubble_id: string | null
          codigo: string
          criado_em: string
          id: string
          valor: number
        }
        Insert: {
          ativo?: boolean
          bubble_id?: string | null
          codigo: string
          criado_em?: string
          id?: string
          valor: number
        }
        Update: {
          ativo?: boolean
          bubble_id?: string | null
          codigo?: string
          criado_em?: string
          id?: string
          valor?: number
        }
        Relationships: []
      }
      configuracoes: {
        Row: { atualizado_em: string; chave: string; valor: string }
        Insert: { atualizado_em?: string; chave: string; valor: string }
        Update: { atualizado_em?: string; chave?: string; valor?: string }
        Relationships: []
      }
      dispositivos_push: {
        Row: {
          ativo: boolean
          atualizado_em: string
          criado_em: string
          id: string
          plataforma: string
          token: string
          usuario_id: string
        }
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          criado_em?: string
          id?: string
          plataforma: string
          token: string
          usuario_id: string
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          criado_em?: string
          id?: string
          plataforma?: string
          token?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "dispositivos_push_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "perfis"
            referencedColumns: ["id"]
          },
        ]
      }
      enderecos: {
        Row: {
          atualizado_em: string
          bairro: string
          cep: string
          cidade: string
          complemento: string | null
          criado_em: string
          estado: string
          id: string
          numero: string
          principal: boolean
          rua: string
          usuario_id: string
        }
        Insert: {
          atualizado_em?: string
          bairro: string
          cep: string
          cidade: string
          complemento?: string | null
          criado_em?: string
          estado: string
          id?: string
          numero: string
          principal?: boolean
          rua: string
          usuario_id: string
        }
        Update: {
          atualizado_em?: string
          bairro?: string
          cep?: string
          cidade?: string
          complemento?: string | null
          criado_em?: string
          estado?: string
          id?: string
          numero?: string
          principal?: boolean
          rua?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "enderecos_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "perfis"
            referencedColumns: ["id"]
          },
        ]
      }
      erros_app: {
        Row: {
          criado_em: string
          fatal: boolean
          id: string
          mensagem: string
          origem: string
          plataforma: string | null
          stack: string | null
          tela: string | null
          usuario_id: string | null
          versao_app: string | null
        }
        Insert: {
          criado_em?: string
          fatal?: boolean
          id?: string
          mensagem: string
          origem: string
          plataforma?: string | null
          stack?: string | null
          tela?: string | null
          usuario_id?: string | null
          versao_app?: string | null
        }
        Update: {
          criado_em?: string
          fatal?: boolean
          id?: string
          mensagem?: string
          origem?: string
          plataforma?: string | null
          stack?: string | null
          tela?: string | null
          usuario_id?: string | null
          versao_app?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "erros_app_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "perfis"
            referencedColumns: ["id"]
          },
        ]
      }
      eventos_push: {
        Row: {
          ativo: boolean
          atualizado_em: string
          chave: string
          corpo: string
          descricao: string
          publico: string
          rota: string | null
          titulo: string
        }
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          chave: string
          corpo: string
          descricao: string
          publico: string
          rota?: string | null
          titulo: string
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          chave?: string
          corpo?: string
          descricao?: string
          publico?: string
          rota?: string | null
          titulo?: string
        }
        Relationships: []
      }
      favoritos: {
        Row: {
          criado_em: string
          produto_id: string
          usuario_id: string
        }
        Insert: {
          criado_em?: string
          produto_id: string
          usuario_id: string
        }
        Update: {
          criado_em?: string
          produto_id?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "favoritos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "favoritos_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "perfis"
            referencedColumns: ["id"]
          },
        ]
      }
      feedbacks: {
        Row: {
          analisado_em: string | null
          consentimento_marketing: boolean
          criado_em: string
          id: string
          motivo_recusa: string | null
          status: string
          texto: string | null
          tipo: string
          usuario_id: string
          video_path: string | null
        }
        Insert: {
          analisado_em?: string | null
          consentimento_marketing: boolean
          criado_em?: string
          id?: string
          motivo_recusa?: string | null
          status?: string
          texto?: string | null
          tipo: string
          usuario_id: string
          video_path?: string | null
        }
        Update: {
          analisado_em?: string | null
          consentimento_marketing?: boolean
          criado_em?: string
          id?: string
          motivo_recusa?: string | null
          status?: string
          texto?: string | null
          tipo?: string
          usuario_id?: string
          video_path?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "feedbacks_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "perfis"
            referencedColumns: ["id"]
          },
        ]
      }
      fila_push: {
        Row: {
          criado_em: string
          erro: string | null
          id: number
          notificacao_id: string
          processado_em: string | null
          status: string
          tentativas: number
        }
        Insert: {
          criado_em?: string
          erro?: string | null
          id?: never
          notificacao_id: string
          processado_em?: string | null
          status?: string
          tentativas?: number
        }
        Update: {
          criado_em?: string
          erro?: string | null
          id?: never
          notificacao_id?: string
          processado_em?: string | null
          status?: string
          tentativas?: number
        }
        Relationships: [
          {
            foreignKeyName: "fila_push_notificacao_id_fkey"
            columns: ["notificacao_id"]
            isOneToOne: false
            referencedRelation: "notificacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      formulario_publico: {
        Row: {
          contato: string
          criado_em: string
          empresa: string | null
          id: string
          nome: string
          respostas: Json
          vinculado_a: string | null
          vinculado_em: string | null
        }
        Insert: {
          contato: string
          criado_em?: string
          empresa?: string | null
          id?: string
          nome: string
          respostas: Json
          vinculado_a?: string | null
          vinculado_em?: string | null
        }
        Update: {
          contato?: string
          criado_em?: string
          empresa?: string | null
          id?: string
          nome?: string
          respostas?: Json
          vinculado_a?: string | null
          vinculado_em?: string | null
        }
        Relationships: []
      }
      formulario_respostas: {
        Row: {
          criado_em: string
          id: string
          respostas: Json
          usuario_id: string
        }
        Insert: {
          criado_em?: string
          id?: string
          respostas: Json
          usuario_id: string
        }
        Update: {
          criado_em?: string
          id?: string
          respostas?: Json
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "formulario_respostas_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: true
            referencedRelation: "perfis"
            referencedColumns: ["id"]
          },
        ]
      }
      kit_itens: {
        Row: {
          id: string
          kit_id: string
          ordem: number
          produto_id: string
          quantidade: number
          santo_id: string | null
        }
        Insert: {
          id?: string
          kit_id: string
          ordem?: number
          produto_id: string
          quantidade: number
          santo_id?: string | null
        }
        Update: {
          id?: string
          kit_id?: string
          ordem?: number
          produto_id?: string
          quantidade?: number
          santo_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "kit_itens_kit_id_fkey"
            columns: ["kit_id"]
            isOneToOne: false
            referencedRelation: "kits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kit_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kit_itens_santo_id_fkey"
            columns: ["santo_id"]
            isOneToOne: false
            referencedRelation: "santos"
            referencedColumns: ["id"]
          },
        ]
      }
      kits: {
        Row: {
          ativo: boolean
          atualizado_em: string
          criado_em: string
          descricao: string | null
          id: string
          imagem_url: string | null
          nome: string
        }
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          criado_em?: string
          descricao?: string | null
          id?: string
          imagem_url?: string | null
          nome: string
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          criado_em?: string
          descricao?: string | null
          id?: string
          imagem_url?: string | null
          nome?: string
        }
        Relationships: []
      }
      notificacoes: {
        Row: {
          catalogo_destino_id: string | null
          corpo: string
          criado_em: string
          criado_por: string | null
          destinatario_id: string | null
          evento: string | null
          id: string
          imagem_url: string | null
          legenda: string | null
          rota_destino: string | null
          titulo: string
        }
        Insert: {
          catalogo_destino_id?: string | null
          corpo: string
          criado_em?: string
          criado_por?: string | null
          destinatario_id?: string | null
          evento?: string | null
          id?: string
          imagem_url?: string | null
          legenda?: string | null
          rota_destino?: string | null
          titulo: string
        }
        Update: {
          catalogo_destino_id?: string | null
          corpo?: string
          criado_em?: string
          criado_por?: string | null
          destinatario_id?: string | null
          evento?: string | null
          id?: string
          imagem_url?: string | null
          legenda?: string | null
          rota_destino?: string | null
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "notificacoes_catalogo_destino_id_fkey"
            columns: ["catalogo_destino_id"]
            isOneToOne: false
            referencedRelation: "catalogos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notificacoes_criado_por_fkey"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "perfis"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notificacoes_destinatario_id_fkey"
            columns: ["destinatario_id"]
            isOneToOne: false
            referencedRelation: "perfis"
            referencedColumns: ["id"]
          },
        ]
      }
      pedido_itens: {
        Row: {
          id: string
          imagem_url: string | null
          pedido_id: string
          personalizacao: string | null
          preco_unitario: number
          produto_id: string | null
          produto_nome: string
          quantidade: number
          santo_id: string | null
          santo_nome: string | null
          sku: string
          subtotal: number
          variacao_id: string | null
          variacao_nome: string | null
        }
        Insert: {
          id?: string
          imagem_url?: string | null
          pedido_id: string
          personalizacao?: string | null
          preco_unitario: number
          produto_id?: string | null
          produto_nome: string
          quantidade: number
          santo_id?: string | null
          santo_nome?: string | null
          sku: string
          subtotal: number
          variacao_id?: string | null
          variacao_nome?: string | null
        }
        Update: {
          id?: string
          imagem_url?: string | null
          pedido_id?: string
          personalizacao?: string | null
          preco_unitario?: number
          produto_id?: string | null
          produto_nome?: string
          quantidade?: number
          santo_id?: string | null
          santo_nome?: string | null
          sku?: string
          subtotal?: number
          variacao_id?: string | null
          variacao_nome?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pedido_itens_variacao_id_fkey"
            columns: ["variacao_id"]
            isOneToOne: false
            referencedRelation: "produto_variacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedido_itens_pedido_id_fkey"
            columns: ["pedido_id"]
            isOneToOne: false
            referencedRelation: "pedidos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedido_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedido_itens_santo_id_fkey"
            columns: ["santo_id"]
            isOneToOne: false
            referencedRelation: "santos"
            referencedColumns: ["id"]
          },
        ]
      }
      pedidos: {
        Row: {
          atualizado_em: string
          cliente_id: string | null
          cliente_snapshot: Json | null
          codigo_rastreio: string | null
          criado_em: string
          cupom_codigo: string | null
          desconto: number
          desconto_pontos: number
          endereco_entrega: Json | null
          id: string
          numero: number
          observacoes: string | null
          pontos_resgate_id: string | null
          status: Database["public"]["Enums"]["status_pedido"]
          status_alterado_em: string
          subtotal: number
          total: number
        }
        Insert: {
          atualizado_em?: string
          cliente_id?: string | null
          cliente_snapshot?: Json | null
          codigo_rastreio?: string | null
          criado_em?: string
          cupom_codigo?: string | null
          desconto?: number
          desconto_pontos?: number
          endereco_entrega?: Json | null
          id?: string
          numero?: never
          observacoes?: string | null
          pontos_resgate_id?: string | null
          status?: Database["public"]["Enums"]["status_pedido"]
          status_alterado_em?: string
          subtotal?: number
          total?: number
        }
        Update: {
          atualizado_em?: string
          cliente_id?: string | null
          cliente_snapshot?: Json | null
          codigo_rastreio?: string | null
          criado_em?: string
          cupom_codigo?: string | null
          desconto?: number
          desconto_pontos?: number
          endereco_entrega?: Json | null
          id?: string
          numero?: never
          observacoes?: string | null
          pontos_resgate_id?: string | null
          status?: Database["public"]["Enums"]["status_pedido"]
          status_alterado_em?: string
          subtotal?: number
          total?: number
        }
        Relationships: [
          {
            foreignKeyName: "pedidos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "perfis"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedidos_pontos_resgate_id_fkey"
            columns: ["pontos_resgate_id"]
            isOneToOne: false
            referencedRelation: "pontos_resgates"
            referencedColumns: ["id"]
          },
        ]
      }
      perfis: {
        Row: {
          aprovado_em: string | null
          atualizado_em: string
          bubble_id: string | null
          cadastro_aprovado: boolean
          carrinho_msg_1dia_em: string | null
          carrinho_msg_60min_em: string | null
          cep: string | null
          cidade: string | null
          cnpj: string | null
          codigo: string | null
          criado_em: string
          foto_url: string | null
          ia_consentimento_em: string | null
          id: string
          limite_credito: number | null
          nome: string
          razao_social: string | null
          telefone: string | null
          tipo: Database["public"]["Enums"]["tipo_usuario"]
          uf: string | null
          ultimo_acesso: string | null
          ultimo_produto_carrinho: string | null
          vendedora_id: string | null
          versao_app: string
          sistema: string | null
        }
        Insert: {
          aprovado_em?: string | null
          atualizado_em?: string
          bubble_id?: string | null
          cadastro_aprovado?: boolean
          carrinho_msg_1dia_em?: string | null
          carrinho_msg_60min_em?: string | null
          cep?: string | null
          cidade?: string | null
          cnpj?: string | null
          codigo?: string | null
          criado_em?: string
          foto_url?: string | null
          ia_consentimento_em?: string | null
          id: string
          limite_credito?: number | null
          nome?: string
          razao_social?: string | null
          telefone?: string | null
          tipo?: Database["public"]["Enums"]["tipo_usuario"]
          uf?: string | null
          ultimo_acesso?: string | null
          ultimo_produto_carrinho?: string | null
          vendedora_id?: string | null
          versao_app?: string
          sistema?: string | null
        }
        Update: {
          aprovado_em?: string | null
          atualizado_em?: string
          bubble_id?: string | null
          cadastro_aprovado?: boolean
          carrinho_msg_1dia_em?: string | null
          carrinho_msg_60min_em?: string | null
          cep?: string | null
          cidade?: string | null
          cnpj?: string | null
          codigo?: string | null
          criado_em?: string
          foto_url?: string | null
          ia_consentimento_em?: string | null
          id?: string
          limite_credito?: number | null
          nome?: string
          razao_social?: string | null
          telefone?: string | null
          tipo?: Database["public"]["Enums"]["tipo_usuario"]
          uf?: string | null
          ultimo_acesso?: string | null
          ultimo_produto_carrinho?: string | null
          vendedora_id?: string | null
          versao_app?: string
          sistema?: string | null
        }
        Relationships: []
      }
      pontos_movimentos: {
        Row: {
          criado_em: string
          descricao: string
          id: string
          motivo: string
          pontos: number
          referencia_id: string | null
          usuario_id: string
        }
        Insert: {
          criado_em?: string
          descricao: string
          id?: string
          motivo: string
          pontos: number
          referencia_id?: string | null
          usuario_id: string
        }
        Update: {
          criado_em?: string
          descricao?: string
          id?: string
          motivo?: string
          pontos?: number
          referencia_id?: string | null
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pontos_movimentos_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "perfis"
            referencedColumns: ["id"]
          },
        ]
      }
      pontos_resgates: {
        Row: {
          criado_em: string
          id: string
          pedido_id: string | null
          percentual: number
          pontos: number
          status: string
          usado_em: string | null
          usuario_id: string
        }
        Insert: {
          criado_em?: string
          id?: string
          pedido_id?: string | null
          percentual: number
          pontos: number
          status?: string
          usado_em?: string | null
          usuario_id: string
        }
        Update: {
          criado_em?: string
          id?: string
          pedido_id?: string | null
          percentual?: number
          pontos?: number
          status?: string
          usado_em?: string | null
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pontos_resgates_pedido_id_fkey"
            columns: ["pedido_id"]
            isOneToOne: false
            referencedRelation: "pedidos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pontos_resgates_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "perfis"
            referencedColumns: ["id"]
          },
        ]
      }
      produto_santos: {
        Row: {
          foto_url: string | null
          produto_id: string
          santo_id: string
        }
        Insert: {
          foto_url?: string | null
          produto_id: string
          santo_id: string
        }
        Update: {
          foto_url?: string | null
          produto_id?: string
          santo_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "produto_santos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_santos_santo_id_fkey"
            columns: ["santo_id"]
            isOneToOne: false
            referencedRelation: "santos"
            referencedColumns: ["id"]
          },
        ]
      }
      produto_visualizacoes: {
        Row: {
          dia: string
          produto_id: string
          usuario_id: string
          vezes: number
        }
        Insert: {
          dia: string
          produto_id: string
          usuario_id?: string
          vezes?: number
        }
        Update: {
          dia?: string
          produto_id?: string
          usuario_id?: string
          vezes?: number
        }
        Relationships: [
          {
            foreignKeyName: "produto_visualizacoes_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
        ]
      }
      produto_variacoes: {
        Row: {
          ativo: boolean
          atualizado_em: string
          criado_em: string
          embalagem: number
          id: string
          imagem_url: string | null
          ordem: number
          preco: number
          preco_efetivo: number | null
          preco_promocional: number | null
          produto_id: string
          rotulo: string
          sku: string | null
        }
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          criado_em?: string
          embalagem?: number
          id?: string
          imagem_url?: string | null
          ordem?: number
          preco: number
          preco_promocional?: number | null
          produto_id: string
          rotulo: string
          sku?: string | null
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          criado_em?: string
          embalagem?: number
          id?: string
          imagem_url?: string | null
          ordem?: number
          preco?: number
          preco_promocional?: number | null
          produto_id?: string
          rotulo?: string
          sku?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "produto_variacoes_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
        ]
      }
      produtos: {
        Row: {
          ativo: boolean
          atualizado_em: string
          bubble_id: string | null
          busca: string | null
          catalogo_id: string | null
          categoria_id: string | null
          criado_em: string
          descricao: string | null
          destaque: boolean
          embalagem: number
          estoque: number | null
          id: string
          imagem_principal: string | null
          imagens: string[]
          nome: string
          personalizavel: boolean
          preco: number
          preco_efetivo: number | null
          preco_promocional: number | null
          referencia: string | null
          sku: string
          vendas: number
          tem_variacoes: boolean
        }
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          bubble_id?: string | null
          busca?: string | null
          catalogo_id?: string | null
          categoria_id?: string | null
          criado_em?: string
          descricao?: string | null
          destaque?: boolean
          embalagem?: number
          estoque?: number | null
          id?: string
          imagem_principal?: string | null
          imagens?: string[]
          nome: string
          personalizavel?: boolean
          preco: number
          preco_efetivo?: number | null
          preco_promocional?: number | null
          referencia?: string | null
          sku: string
          vendas?: number
          tem_variacoes?: boolean
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          bubble_id?: string | null
          busca?: string | null
          catalogo_id?: string | null
          categoria_id?: string | null
          criado_em?: string
          descricao?: string | null
          destaque?: boolean
          embalagem?: number
          estoque?: number | null
          id?: string
          imagem_principal?: string | null
          imagens?: string[]
          nome?: string
          personalizavel?: boolean
          preco?: number
          preco_efetivo?: number | null
          preco_promocional?: number | null
          referencia?: string | null
          sku?: string
          vendas?: number
          tem_variacoes?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "produtos_catalogo_id_fkey"
            columns: ["catalogo_id"]
            isOneToOne: false
            referencedRelation: "catalogos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produtos_categoria_id_fkey"
            columns: ["categoria_id"]
            isOneToOne: false
            referencedRelation: "categorias"
            referencedColumns: ["id"]
          },
        ]
      }
      santos: {
        Row: {
          ativo: boolean
          atualizado_em: string
          bubble_id: string | null
          codigo: string | null
          criado_em: string
          foto_url: string | null
          id: string
          nome: string
          ordem: number
        }
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          bubble_id?: string | null
          codigo?: string | null
          criado_em?: string
          foto_url?: string | null
          id?: string
          nome: string
          ordem?: number
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          bubble_id?: string | null
          codigo?: string | null
          criado_em?: string
          foto_url?: string | null
          id?: string
          nome?: string
          ordem?: number
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      adicionar_ao_carrinho: {
        Args: {
          p_personalizacao?: string | null
          p_produto_id: string
          p_quantidade?: number
          p_santo_id?: string
          p_variacao_id?: string
        }
        Returns: {
          atualizado_em: string
          criado_em: string
          id: string
          personalizacao: string | null
          produto_id: string
          quantidade: number
          santo_id: string | null
          usuario_id: string
          variacao_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "carrinho_itens"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      adicionar_kit_ao_carrinho: {
        Args: { p_kit_id: string }
        Returns: {
          itens_adicionados: number
          itens_indisponiveis: number
        }[]
      }
      admin_separar_variacao: {
        Args: { p_variacao: string }
        Returns: Json
      }
      admin_juntar_em_variacoes: {
        Args: { p_itens: Json; p_nome: string; p_principal: string }
        Returns: Json
      }
      admin_vincular_formulario: {
        Args: { p_id: string; p_usuario: string }
        Returns: undefined
      }
      admin_avaliar_feedback: {
        Args: { p_aprovar: boolean; p_id: string; p_motivo?: string }
        Returns: undefined
      }
      admin_contar_publico: { Args: { p_publico: Json }; Returns: Json }
      admin_enviar_notificacao: {
        Args: { p_corpo: string; p_imagem_url: string; p_legenda: string; p_publico: Json; p_rota: string; p_titulo: string }
        Returns: number
      }
      admin_salvar_kit: {
        Args: {
          p_ativo: boolean
          p_descricao: string | null
          p_id: string | null
          p_imagem_url: string | null
          p_itens: Json
          p_nome: string
        }
        Returns: string
      }
      cancelar_resgate_pontos: { Args: { p_id: string }; Returns: undefined }
      carrinho_compartilhado_itens: {
        Args: { p_id: string }
        Returns: {
          embalagem: number
          imagem_principal: string
          nome: string
          preco: number
          preco_promocional: number
          produto_id: string
          quantidade: number
          santo_id: string
          santo_nome: string
          sku: string
        }[]
      }
      carrinho_compartilhado_itens_v2: {
        Args: { p_id: string }
        Returns: {
          embalagem: number
          imagem_principal: string
          nome: string
          personalizacao: string
          preco: number
          preco_promocional: number
          produto_id: string
          quantidade: number
          santo_id: string
          santo_nome: string
          sku: string
          variacao_id: string
          variacao_rotulo: string
        }[]
      }
      carrinhos_abandonados: {
        Args: never
        Returns: {
          codigo: string
          itens: number
          nome: string
          razao_social: string
          telefone: string
          ultimo_acesso: string
          ultimo_produto_carrinho: string
          usuario_id: string
          valor: number
          whatsapp_enviado: boolean
        }[]
      }
      catalogos_da_categoria: {
        Args: { p_categoria_id: string }
        Returns: {
          id: string
          nome: string
          qtd: number
        }[]
      }
      categorias_do_catalogo: {
        Args: { p_catalogo_id: string }
        Returns: {
          id: string
          nome: string
          qtd: number
        }[]
      }
      cnpj_disponivel: { Args: { p_cnpj: string }; Returns: boolean }
      compartilhar_carrinho: { Args: never; Returns: string }
      criar_pedido: {
        Args: {
          p_cupom?: string
          p_endereco_id: string
          p_observacoes?: string
        }
        Returns: {
          numero: number
          pedido_id: string
          total: number
        }[]
      }
      eh_admin: { Args: never; Returns: boolean }
      enviar_feedback: {
        Args: {
          p_consentimento: boolean
          p_texto: string | null
          p_tipo: string
          p_video_path: string | null
        }
        Returns: string
      }
      excluir_minha_conta: { Args: never; Returns: undefined }
      formatar_reais: { Args: { v: number }; Returns: string }
      importar_produtos_lote: {
        Args: { p_catalogo_id?: string; p_categoria_id?: string; p_itens: Json }
        Returns: Json
      }
      metricas_admin: { Args: never; Returns: Json }
      painel_resumo: {
        Args: { p_fim: string; p_inicio: string }
        Returns: Json
      }
      pedido_atualizar_vendas: { Args: { p_uid: string }; Returns: undefined }
      pedido_copiar_itens: {
        Args: { p_pedido_id: string; p_uid: string }
        Returns: undefined
      }
      pedido_limpar_carrinho: { Args: { p_uid: string }; Returns: undefined }
      pedido_resetar_avisos_carrinho: {
        Args: { p_uid: string }
        Returns: undefined
      }
      pode_comprar: { Args: never; Returns: boolean }
      produtos_busca: {
        Args: { p_limite?: number; p_offset?: number; p_termo: string }
        Returns: {
          embalagem: number
          id: string
          imagem_principal: string
          nome: string
          preco: number
          preco_efetivo: number
          preco_promocional: number
          sku: string
          total: number
        }[]
      }
      produtos_por_codigos: {
        Args: { p_skus: string[] }
        Returns: {
          ativo: boolean
          embalagem: number
          id: string
          nome: string
          personalizavel: boolean
          sku: string
          termo_buscado: string
        }[]
      }
      produtos_recomendados: {
        Args: { p_minimo?: number; p_produto_id: string }
        Returns: {
          ativo: boolean
          atualizado_em: string
          bubble_id: string | null
          busca: string | null
          catalogo_id: string | null
          categoria_id: string | null
          criado_em: string
          descricao: string | null
          destaque: boolean
          embalagem: number
          estoque: number | null
          id: string
          imagem_principal: string | null
          imagens: string[]
          nome: string
          personalizavel: boolean
          preco: number
          preco_efetivo: number | null
          preco_promocional: number | null
          referencia: string | null
          sku: string
          tem_variacoes: boolean
          vendas: number
        }[]
        SetofOptions: {
          from: "*"
          to: "produtos"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      push_segredo_confere: { Args: { p_segredo: string }; Returns: boolean }
      contar_notificacoes_nao_lidas: { Args: never; Returns: number }
      marcar_notificacoes_lidas: { Args: never; Returns: undefined }
      registrar_dispositivo: {
        Args: { p_plataforma: string; p_token: string }
        Returns: undefined
      }
      registrar_visualizacao_produto: {
        Args: { p_produto_id: string }
        Returns: undefined
      }
      relatorio_clientes: {
        Args: never
        Returns: {
          aprovado: boolean
          cadastrado_em: string
          cidade: string
          cliente_id: string
          codigo: string
          dias_sem_comprar: number
          intervalo_medio_dias: number
          nome: string
          pedidos: number
          primeira_compra: string
          razao_social: string
          telefone: string
          ticket_medio: number
          total_gasto: number
          uf: string
          ultima_compra: string
          ultimo_acesso: string
        }[]
      }
      relatorio_custo_ia: {
        Args: { p_fim: string; p_inicio: string }
        Returns: Json
      }
      relatorio_interesse: {
        Args: { p_fim: string; p_inicio: string; p_min_vezes?: number }
        Returns: {
          cliente: string
          cliente_id: string
          imagem: string
          produto: string
          produto_id: string
          sku: string
          telefone: string
          ultima_vez: string
          vezes: number
        }[]
      }
      relatorio_produtos: {
        Args: { p_fim: string; p_inicio: string }
        Returns: {
          ativo: boolean
          categoria: string
          criado_em: string
          faturamento: number
          imagem: string
          nome: string
          pedidos: number
          preco: number
          produto_id: string
          sku: string
          ultima_venda: string
          unidades: number
          visitantes: number
          visualizacoes: number
        }[]
      }
      remover_dispositivo: { Args: { p_token: string }; Returns: undefined }
      repetir_pedido: {
        Args: { p_pedido_id: string }
        Returns: {
          itens_adicionados: number
          itens_indisponiveis: number
        }[]
      }
      reservar_fila_push: {
        Args: { p_limite?: number }
        Returns: {
          id: number
          notificacao_id: string
        }[]
      }
      resgatar_pontos: { Args: { p_pontos: number }; Returns: string }
      responder_formulario: { Args: { p_respostas: Json }; Returns: undefined }
      status_pedido_rotulo: {
        Args: { s: Database["public"]["Enums"]["status_pedido"] }
        Returns: string
      }
      tokens_clientes_aprovados: {
        Args: never
        Returns: {
          token: string
        }[]
      }
      validar_cupom: {
        Args: { p_codigo: string }
        Returns: {
          codigo: string
          valor: number
        }[]
      }
    }
    Enums: {
      status_pedido:
        | "aguardando_pagamento"
        | "pago"
        | "em_separacao"
        | "em_producao"
        | "enviado"
        | "entregue"
        | "cancelado"
      tipo_usuario: "admin" | "cliente" | "vendedora" | "catalogo"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      status_pedido: [
        "aguardando_pagamento",
        "pago",
        "em_separacao",
        "em_producao",
        "enviado",
        "entregue",
        "cancelado",
      ],
      tipo_usuario: ["admin", "cliente", "vendedora", "catalogo"],
    },
  },
} as const
