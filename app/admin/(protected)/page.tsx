import { createServiceRoleClient } from "@/lib/supabase/server";
import { EditExperienceModal } from "@/components/admin/EditExperienceModal";
import { EditGiftModal } from "@/components/admin/EditGiftModal";
import { EditPillarModal } from "@/components/admin/EditPillarModal";
import { EditLetterModal } from "@/components/admin/EditLetterModal";
import { EditNasaItemModal } from "@/components/admin/EditNasaItemModal";
import { EditQuestionModal } from "@/components/admin/EditQuestionModal";
import { AdminTabPanel } from "@/components/admin/AdminTabPanel";
import { EditSiteSettingsForm, type SiteOverview } from "@/components/admin/EditSiteSettingsForm";
import { getSiteSettings } from "@/lib/settings/getSiteSettings";

type SessionStatsRow = {
  correct_answers: number;
  final_letter_unlocked: boolean;
  updated_at: string;
};

type QuestionRow = {
  id: string;
  order_index: number;
  prompt: string;
  options: { id: string; label: string }[];
  chapter_id: string;
};

type ChapterRow = {
  id: string;
  order_index: number;
  title: string;
};

// Busca os dados dos dois painéis (Conteúdo e Perguntas) de uma vez só, no
// mesmo carregamento — trocar de aba depois é só alternar visibilidade,
// sem navegação nem nova ida ao banco.
export default async function AdminPage() {
  const supabase = createServiceRoleClient();

  const [
    { data: experience },
    { data: gifts },
    { data: pillars },
    { data: letter },
    { data: nasaItems },
    { data: chapters },
    { data: questions },
    settings,
    { count: totalSessions },
    { count: sessionsInProgress },
    { data: sessionStats },
    { count: giftsUnlocked },
  ] = await Promise.all([
    supabase.from("experiences").select("main_photo_url, background_music_url").maybeSingle(),
    supabase
      .from("gifts")
      .select("id, gift_number, responsible_person, location_type, clue, location, message_after_unlock")
      .order("gift_number", { ascending: true }),
    supabase.from("pillar_messages").select("pillar, message, photo_url, video_url, audio_url"),
    supabase.from("final_letters").select("image_url, transcript").maybeSingle(),
    supabase
      .from("nasa_items")
      .select("id, order_index, image_url, object_name, year, description, credit, source_url")
      .order("order_index", { ascending: true }),
    supabase
      .from("chapters")
      .select("id, order_index, title")
      .order("order_index", { ascending: true })
      .returns<ChapterRow[]>(),
    supabase
      .from("questions")
      .select("id, order_index, prompt, options, chapter_id")
      .order("order_index", { ascending: true })
      .returns<QuestionRow[]>(),
    getSiteSettings(supabase),
    supabase.from("sessions").select("id", { count: "exact", head: true }),
    supabase
      .from("sessions")
      .select("id", { count: "exact", head: true })
      .eq("final_letter_unlocked", false),
    supabase
      .from("sessions")
      .select("correct_answers, final_letter_unlocked, updated_at")
      .returns<SessionStatsRow[]>(),
    supabase
      .from("gift_unlocks")
      .select("id", { count: "exact", head: true })
      .not("unlocked_at", "is", null),
  ]);

  const totalQuestions = (questions ?? []).length || 1;
  const averageProgressPercent = sessionStats?.length
    ? Math.round(
        (sessionStats.reduce((sum, s) => sum + s.correct_answers, 0) /
          (sessionStats.length * totalQuestions)) *
          100
      )
    : 0;
  const lastActivityAt =
    sessionStats?.reduce<string | null>(
      (latest, s) => (!latest || s.updated_at > latest ? s.updated_at : latest),
      null
    ) ?? null;

  const overview: SiteOverview = {
    totalSessions: totalSessions ?? 0,
    sessionsInProgress: sessionsInProgress ?? 0,
    averageProgressPercent,
    giftsUnlocked: giftsUnlocked ?? 0,
    lastActivityAt,
    chaptersConfigured: (chapters ?? []).length,
    mainPhotoConfigured: Boolean(experience?.main_photo_url),
    backgroundMusicConfigured: Boolean(experience?.background_music_url),
  };

  return (
    <>
      <AdminTabPanel tab="content">
        <div className="flex max-w-4xl flex-col gap-10">
          <div>
            <h1 className="font-display text-2xl text-ivory">Conteúdo</h1>
            <p className="mt-1 font-sans text-sm text-silver/60">
              Clique em &quot;Editar&quot; para abrir cada item num modal.
            </p>
          </div>

          <section className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <EditExperienceModal experience={experience} />
          </section>

          <section className="flex flex-col gap-3">
            <h2 className="font-display text-lg text-ivory">Presentes</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {(gifts ?? []).map((gift, index) => (
                <EditGiftModal key={gift.id} gift={gift} index={index} />
              ))}
            </div>
          </section>

          <section className="flex flex-col gap-3">
            <h2 className="font-display text-lg text-ivory">Helena e Laura</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {(pillars ?? []).map((pillar, index) => (
                <EditPillarModal key={pillar.pillar} pillar={pillar} index={index} />
              ))}
            </div>
          </section>

          <section className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <EditLetterModal letter={letter} index={0} />
          </section>

          <section className="flex flex-col gap-3">
            <h2 className="font-display text-lg text-ivory">Galeria da NASA</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {(nasaItems ?? []).map((item, index) => (
                <EditNasaItemModal key={item.id} item={item} index={index} />
              ))}
            </div>
          </section>
        </div>
      </AdminTabPanel>

      <AdminTabPanel tab="questions">
        <div className="flex max-w-4xl flex-col gap-10">
          <div>
            <h1 className="font-display text-2xl text-ivory">Perguntas</h1>
            <p className="mt-1 font-sans text-sm text-silver/60">
              Por segurança, a resposta correta atual nunca é exibida — só é possível
              definir uma nova. Clique em &quot;Editar&quot; para abrir cada pergunta num modal.
            </p>
          </div>

          {(chapters ?? []).map((chapter) => (
            <section key={chapter.id} className="flex flex-col gap-3">
              <h2 className="font-display text-lg text-ivory">
                Capítulo {chapter.order_index} — {chapter.title}
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {(questions ?? [])
                  .filter((q) => q.chapter_id === chapter.id)
                  .map((question, index) => (
                    <EditQuestionModal key={question.id} question={question} index={index} />
                  ))}
              </div>
            </section>
          ))}
        </div>
      </AdminTabPanel>

      <AdminTabPanel tab="settings">
        <EditSiteSettingsForm settings={settings} overview={overview} />
      </AdminTabPanel>
    </>
  );
}
