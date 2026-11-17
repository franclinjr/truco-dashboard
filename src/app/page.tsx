import { redirect } from "next/navigation";

/** A raiz leva ao início do organizador; o proxy manda para /entrar quem não está logado. */
export default function Home() {
  redirect("/campeonatos");
}
