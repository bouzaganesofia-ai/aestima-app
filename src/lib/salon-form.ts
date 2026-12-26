import type { Lang } from "./types";

// The questions each salon answers once. The keys are checked again by space_form in the database.
export type FormKey = "services" | "hours" | "booking" | "clients" | "tone" | "faq" | "goal" | "avoid" | "contact";
export type SalonForm = { business_id: string; answers: Partial<Record<FormKey, string>>; sent: boolean };
type Question = { key: FormKey; required?: boolean; rows?: number; label: Record<Lang, string>; hint: Record<Lang, string> };

export const QUESTIONS: Question[] = [
  { key: "services", required: true, rows: 6, label: { fr: "Vos prestations et vos prix", en: "Your services and prices" }, hint: { fr: "Une par ligne. Exemple : Pose gel, 45 €, 1 h", en: "One per line. Example: Gel nails, €45, 1 h" } },
  { key: "hours", required: true, rows: 3, label: { fr: "Vos horaires", en: "Your opening hours" }, hint: { fr: "Exemple : mardi à samedi, 9 h à 19 h", en: "Example: Tuesday to Saturday, 9 am to 7 pm" } },
  { key: "faq", required: true, rows: 6, label: { fr: "Les questions qu’on vous pose souvent, et vos réponses", en: "Questions you often get, and your answers" }, hint: { fr: "Elles serviront à répondre à vos messages Instagram.", en: "We use them to answer your Instagram messages." } },
  { key: "booking", label: { fr: "Votre lien de réservation", en: "Your booking link" }, hint: { fr: "Planity ou autre. Laissez vide si vous réservez par message.", en: "Planity or another one. Leave empty if you book by message." } },
  { key: "clients", rows: 2, label: { fr: "Vos clientes préférées", en: "Your favourite clients" }, hint: { fr: "Âge, style, ce qu’elles aiment chez vous", en: "Age, style, what they like about you" } },
  { key: "tone", rows: 2, label: { fr: "Comment vous leur parlez", en: "How you talk to them" }, hint: { fr: "Tutoiement ou vouvoiement, plutôt douce, drôle, chic…", en: "Formal or casual, gentle, funny, chic…" } },
  { key: "goal", rows: 2, label: { fr: "Ce que vous voulez en premier", en: "What you want first" }, hint: { fr: "Exemple : remplir les mardis, vendre plus de soins", en: "Example: fill Tuesdays, sell more treatments" } },
  { key: "avoid", rows: 2, label: { fr: "Ce qu’il ne faut pas montrer", en: "What we should not show" }, hint: { fr: "Visages, une prestation que vous arrêtez…", en: "Faces, a service you are stopping…" } },
  { key: "contact", label: { fr: "Le meilleur moyen de vous joindre", en: "The best way to reach you" }, hint: { fr: "WhatsApp, téléphone, et à quel moment", en: "WhatsApp, phone, and when" } },
];

export const formText = {
  fr: {
    title: ["Votre", "fiche salon"], lead: "10 minutes, une seule fois. On s’en sert pour vos contenus et vos réponses.", card: "Remplir votre fiche salon", cardSub: "10 minutes pour bien démarrer",
    more: "Votre fiche salon", moreSub: "Prestations, horaires, questions fréquentes", save: "Garder pour plus tard", send: "Envoyer à Aestima", update: "Enregistrer les changements",
    saved: "C’est gardé. Vous pourrez continuer plus tard.", sent: "Merci, votre fiche est envoyée.", required: "à remplir", back: "Retour",
    photosTitle: ["Vos", "photos"], photosLead: "Vos réalisations, votre salon, vous au travail.", consent: "Envoyez seulement les photos pour lesquelles la cliente est d’accord.", add: "Ajouter des photos",
    sending: (i: number, n: number) => `Envoi de la photo ${i} sur ${n}…`, added: (n: number) => (n === 1 ? "1 photo envoyée." : `${n} photos envoyées.`), failed: (n: number) => (n === 1 ? "1 photo n’est pas partie. Réessayez." : `${n} photos ne sont pas parties. Réessayez.`),
    count: (n: number) => (n === 1 ? "1 photo reçue" : `${n} photos reçues`), morePhotos: "Envoyer des photos", morePhotosSub: "Elles arrivent directement chez Aestima", none: "Aucune photo pour le moment.", removePhoto: "Supprimer cette photo", confirmPhoto: "Confirmer",
    openForm: "Remplir", openPhotos: "Envoyer",
    adminForm: "Fiche du salon", adminWaiting: "Pas encore remplie. Elle apparaît dans son espace.", adminDraft: "Commencée, pas encore envoyée.", adminPhotos: "Photos reçues",
  },
  en: {
    title: ["Your", "salon form"], lead: "10 minutes, only once. We use it for your content and your replies.", card: "Fill in your salon form", cardSub: "10 minutes for a good start",
    more: "Your salon form", moreSub: "Services, hours, common questions", save: "Keep for later", send: "Send to Aestima", update: "Save the changes",
    saved: "Saved. You can continue later.", sent: "Thank you, your form has been sent.", required: "needed", back: "Back",
    photosTitle: ["Your", "photos"], photosLead: "Your work, your salon, you at work.", consent: "Only send photos the client has agreed to.", add: "Add photos",
    sending: (i: number, n: number) => `Sending photo ${i} of ${n}…`, added: (n: number) => (n === 1 ? "1 photo sent." : `${n} photos sent.`), failed: (n: number) => (n === 1 ? "1 photo was not sent. Try again." : `${n} photos were not sent. Try again.`),
    count: (n: number) => (n === 1 ? "1 photo received" : `${n} photos received`), morePhotos: "Send photos", morePhotosSub: "They go straight to Aestima", none: "No photos yet.", removePhoto: "Delete this photo", confirmPhoto: "Confirm",
    openForm: "Fill in", openPhotos: "Send",
    adminForm: "Salon form", adminWaiting: "Not filled in yet. It shows in her space.", adminDraft: "Started, not sent yet.", adminPhotos: "Photos received",
  },
};
