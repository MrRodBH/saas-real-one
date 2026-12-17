import * as React from "react";
import { Body, Button, Container, Head, Heading, Hr, Html, Preview, Text } from "@react-email/components";
import type { TemplateEntry } from "./registry";

interface Props { empresa?: string; email?: string; link?: string }

const ConfirmarEmailContato = ({ empresa = "sua imobiliária", email = "", link = "#" }: Props) => (
  <Html lang="pt-BR" dir="ltr">
    <Head />
    <Preview>Confirme o e-mail de contato do site de {empresa}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Heading style={h1}>Confirme o e-mail de contato</Heading>
        <Text style={p}>
          {email ? <><strong>{email}</strong> foi informado</> : "Este e-mail foi informado"} como e-mail de contato do site de <strong>{empresa}</strong>.
          Para que ele apareça no site, confirme que esta caixa de entrada é sua.
        </Text>
        <Button href={link} style={btn}>Confirmar este e-mail</Button>
        <Text style={small}>
          Se o botão não funcionar, copie e cole este link no navegador:
          <br />
          <span style={{ wordBreak: "break-all", color: "#0b3a3a" }}>{link}</span>
        </Text>
        <Hr style={hr} />
        <Text style={footer}>O link vale por 48 horas. Se você não reconhece este pedido, ignore esta mensagem: nada será publicado com este e-mail.</Text>
      </Container>
    </Body>
  </Html>
);

const main = { backgroundColor: "#ffffff", fontFamily: "Arial, Helvetica, sans-serif" };
const container = { margin: "0 auto", padding: "24px", maxWidth: "560px" };
const h1 = { fontSize: "22px", color: "#123f47", margin: "0 0 16px" };
const p = { fontSize: "15px", color: "#1f2937", lineHeight: "1.6", margin: "0 0 24px" };
const btn = { backgroundColor: "#123f47", color: "#ffffff", fontSize: "15px", fontWeight: "bold" as const, borderRadius: "8px", padding: "12px 22px", textDecoration: "none" };
const small = { fontSize: "13px", color: "#4b5563", lineHeight: "1.6", margin: "24px 0 0" };
const hr = { borderColor: "#e5e7eb", margin: "24px 0 12px" };
const footer = { fontSize: "12px", color: "#6b7280", lineHeight: "1.6" };

export const template: TemplateEntry = {
  component: ConfirmarEmailContato,
  subject: (data) => `Confirme o e-mail de contato do site de ${data["empresa"] ?? "sua imobiliária"}`,
  displayName: "Confirmar e-mail de contato do site",
  previewData: { empresa: "Imobiliária Horizonte", email: "contato@exemplo.com.br", link: "https://example.test/confirmar-email?codigo=..." },
};
