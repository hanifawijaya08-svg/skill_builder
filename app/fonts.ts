import {
  DM_Sans,
  Fira_Code,
  IBM_Plex_Mono,
  IBM_Plex_Sans,
  Inter,
  JetBrains_Mono,
  Manrope,
  Newsreader,
  Nunito_Sans,
  Plus_Jakarta_Sans,
  Red_Hat_Mono,
  Source_Code_Pro,
  Space_Grotesk,
  Space_Mono,
} from "next/font/google";

const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "600", "700"], display: "swap", variable: "--font-preview-inter" });
const plusJakartaSans = Plus_Jakarta_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700"], display: "swap", variable: "--font-preview-plus-jakarta-sans" });
const ibmPlexSans = IBM_Plex_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700"], display: "swap", variable: "--font-preview-ibm-plex-sans" });
const dmSans = DM_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700"], display: "swap", variable: "--font-preview-dm-sans" });
const newsreader = Newsreader({ subsets: ["latin"], weight: ["400", "500", "600", "700"], display: "swap", variable: "--font-preview-newsreader" });
const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], weight: ["400", "500", "600", "700"], display: "swap", variable: "--font-preview-space-grotesk" });
const nunitoSans = Nunito_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700"], display: "swap", variable: "--font-preview-nunito-sans" });
const manrope = Manrope({ subsets: ["latin"], weight: ["400", "500", "600", "700"], display: "swap", variable: "--font-preview-manrope" });

const jetbrainsMono = JetBrains_Mono({ subsets: ["latin"], weight: ["400", "500", "600", "700"], display: "swap", variable: "--font-preview-jetbrains-mono" });
const redHatMono = Red_Hat_Mono({ subsets: ["latin"], weight: ["400", "500", "600", "700"], display: "swap", variable: "--font-preview-red-hat-mono" });
const ibmPlexMono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500", "600", "700"], display: "swap", variable: "--font-preview-ibm-plex-mono" });
const firaCode = Fira_Code({ subsets: ["latin"], weight: ["400", "500", "600", "700"], display: "swap", variable: "--font-preview-fira-code" });
const sourceCodePro = Source_Code_Pro({ subsets: ["latin"], weight: ["400", "500", "600", "700"], display: "swap", variable: "--font-preview-source-code-pro" });
const spaceMono = Space_Mono({ subsets: ["latin"], weight: ["400", "700"], display: "swap", variable: "--font-preview-space-mono" });

export const PREVIEW_FONT_CLASSES = [
  inter.variable,
  plusJakartaSans.variable,
  ibmPlexSans.variable,
  dmSans.variable,
  newsreader.variable,
  spaceGrotesk.variable,
  nunitoSans.variable,
  manrope.variable,
  jetbrainsMono.variable,
  redHatMono.variable,
  ibmPlexMono.variable,
  firaCode.variable,
  sourceCodePro.variable,
  spaceMono.variable,
].join(" ");
