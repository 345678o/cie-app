import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useMemo, useState } from "react";
import {
  Alert,
  Dimensions,
  FlatList,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { HamburgerButton } from "@/components/HamburgerButton";
import { SearchBar } from "@/components/SearchBar";
import { useUser } from "@/context/UserContext";
import { useColors } from "@/hooks/useColors";

/* ─── Types ─────────────────────────────────────────────── */
type FileType = "image" | "video" | "pdf" | "doc" | "sheet" | "slide" | "zip";

interface ResourceFile {
  id: string;
  name: string;
  type: FileType;
  size: string;
  folderId: string;
  uploadedBy: string;
  uploaderInitials: string;
  uploaderColor: string;
  uploadedAt: string;
  starred: boolean;
  description?: string;
}

interface ResourceFolder {
  id: string;
  name: string;
  icon: React.ComponentProps<typeof Feather>["name"];
  color: string;
  bg: string;
  description: string;
}

/* ─── Config ─────────────────────────────────────────────── */
const FILE_TYPE_CONFIG: Record<FileType, { icon: React.ComponentProps<typeof Feather>["name"]; color: string; bg: string; label: string }> = {
  image: { icon: "image",     color: "#7C3AED", bg: "#EDE9FE", label: "Image"     },
  video: { icon: "film",      color: "#1D4ED8", bg: "#DBEAFE", label: "Video"     },
  pdf:   { icon: "file-text", color: "#DC2626", bg: "#FEE2E2", label: "PDF"       },
  doc:   { icon: "file-text", color: "#1D4ED8", bg: "#DBEAFE", label: "Document"  },
  sheet: { icon: "grid",      color: "#15803D", bg: "#DCFCE7", label: "Spreadsheet"},
  slide: { icon: "monitor",   color: "#B45309", bg: "#FEF3C7", label: "Slides"    },
  zip:   { icon: "archive",   color: "#6B7280", bg: "#F3F4F6", label: "Archive"   },
};

const FOLDERS: ResourceFolder[] = [
  { id: "events",    name: "Event Photos",  icon: "camera",     color: "#1D4ED8", bg: "#DBEAFE", description: "Photos and videos from all CIE events" },
  { id: "docs",      name: "Documents",     icon: "file-text",  color: "#DC2626", bg: "#FEE2E2", description: "Guides, rules, and official documents"  },
  { id: "templates", name: "Templates",     icon: "copy",       color: "#7C3AED", bg: "#EDE9FE", description: "Reusable templates for common tasks"     },
  { id: "media",     name: "Brand Assets",  icon: "aperture",   color: "#15803D", bg: "#DCFCE7", description: "Logos, banners, and brand materials"     },
];

const SAMPLE_FILES: ResourceFile[] = [
  /* Event Photos */
  { id: "f1",  name: "Hackathon_Opening.jpg",      type: "image", size: "3.2 MB", folderId: "events",    uploadedBy: "Arjun Kapoor",  uploaderInitials: "AK", uploaderColor: "#7C3AED", uploadedAt: "2 days ago",  starred: true  },
  { id: "f2",  name: "Hackathon_Team_Alpha.jpg",   type: "image", size: "2.8 MB", folderId: "events",    uploadedBy: "Sneha Patel",   uploaderInitials: "SP", uploaderColor: "#1D4ED8", uploadedAt: "2 days ago",  starred: false },
  { id: "f3",  name: "AllHands_May_Session.mp4",   type: "video", size: "128 MB", folderId: "events",    uploadedBy: "Jordan Lee",    uploaderInitials: "JL", uploaderColor: "#22C55E", uploadedAt: "5 days ago",  starred: false },
  { id: "f4",  name: "UIWorkshop_Photos.zip",      type: "zip",   size: "45 MB",  folderId: "events",    uploadedBy: "Casey Wong",    uploaderInitials: "CW", uploaderColor: "#E11D48", uploadedAt: "1 week ago",  starred: false },
  { id: "f5",  name: "TechFest_Highlights.mp4",    type: "video", size: "210 MB", folderId: "events",    uploadedBy: "Priya Nair",    uploaderInitials: "PN", uploaderColor: "#F59E0B", uploadedAt: "2 weeks ago", starred: true  },
  { id: "f6",  name: "Semester_Celebration.jpg",   type: "image", size: "4.1 MB", folderId: "events",    uploadedBy: "Dev Mehta",     uploaderInitials: "DM", uploaderColor: "#8B5CF6", uploadedAt: "3 weeks ago", starred: false },
  /* Documents */
  { id: "f7",  name: "CIE_Constitution_v3.pdf",    type: "pdf",   size: "1.4 MB", folderId: "docs",      uploadedBy: "Arjun Kapoor",  uploaderInitials: "AK", uploaderColor: "#7C3AED", uploadedAt: "1 month ago", starred: true  },
  { id: "f8",  name: "Event_Planning_Guide.pdf",   type: "pdf",   size: "2.1 MB", folderId: "docs",      uploadedBy: "Sneha Patel",   uploaderInitials: "SP", uploaderColor: "#1D4ED8", uploadedAt: "3 weeks ago", starred: false },
  { id: "f9",  name: "Membership_Handbook.pdf",    type: "pdf",   size: "890 KB", folderId: "docs",      uploadedBy: "Arjun Kapoor",  uploaderInitials: "AK", uploaderColor: "#7C3AED", uploadedAt: "2 months ago",starred: true  },
  { id: "f10", name: "Code_of_Conduct.pdf",        type: "pdf",   size: "420 KB", folderId: "docs",      uploadedBy: "Rohan Gupta",   uploaderInitials: "RG", uploaderColor: "#059669", uploadedAt: "2 months ago",starred: false },
  { id: "f11", name: "Finance_Policy.pdf",         type: "pdf",   size: "650 KB", folderId: "docs",      uploadedBy: "Kabir Singh",   uploaderInitials: "KS", uploaderColor: "#D97706", uploadedAt: "6 weeks ago", starred: false },
  /* Templates */
  { id: "f12", name: "Event_Proposal.docx",        type: "doc",   size: "340 KB", folderId: "templates", uploadedBy: "Sneha Patel",   uploaderInitials: "SP", uploaderColor: "#1D4ED8", uploadedAt: "1 month ago", starred: true  },
  { id: "f13", name: "Budget_Tracker.xlsx",        type: "sheet", size: "280 KB", folderId: "templates", uploadedBy: "Kabir Singh",   uploaderInitials: "KS", uploaderColor: "#D97706", uploadedAt: "6 weeks ago", starred: false },
  { id: "f14", name: "Sponsorship_Deck.pptx",      type: "slide", size: "8.2 MB", folderId: "templates", uploadedBy: "Arjun Kapoor",  uploaderInitials: "AK", uploaderColor: "#7C3AED", uploadedAt: "2 months ago",starred: true  },
  { id: "f15", name: "Task_Assignment_Form.pdf",   type: "pdf",   size: "190 KB", folderId: "templates", uploadedBy: "Jordan Lee",    uploaderInitials: "JL", uploaderColor: "#22C55E", uploadedAt: "3 months ago",starred: false },
  { id: "f16", name: "Meeting_Minutes.docx",       type: "doc",   size: "120 KB", folderId: "templates", uploadedBy: "Priya Nair",    uploaderInitials: "PN", uploaderColor: "#F59E0B", uploadedAt: "1 month ago", starred: false },
  /* Brand Assets */
  { id: "f17", name: "CIE_Logo_Primary.png",       type: "image", size: "420 KB", folderId: "media",     uploadedBy: "Arjun Kapoor",  uploaderInitials: "AK", uploaderColor: "#7C3AED", uploadedAt: "3 months ago",starred: true  },
  { id: "f18", name: "CIE_Logo_White.png",         type: "image", size: "380 KB", folderId: "media",     uploadedBy: "Arjun Kapoor",  uploaderInitials: "AK", uploaderColor: "#7C3AED", uploadedAt: "3 months ago",starred: false },
  { id: "f19", name: "Event_Banner_Template.psd",  type: "zip",   size: "24 MB",  folderId: "media",     uploadedBy: "Isha Reddy",    uploaderInitials: "IR", uploaderColor: "#0284C7", uploadedAt: "6 weeks ago", starred: true  },
  { id: "f20", name: "Social_Post_Pack.zip",       type: "zip",   size: "18 MB",  folderId: "media",     uploadedBy: "Dev Mehta",     uploaderInitials: "DM", uploaderColor: "#8B5CF6", uploadedAt: "1 month ago", starred: false },
];

const TYPE_FILTERS: { label: string; value: FileType | "all" }[] = [
  { label: "All",        value: "all"   },
  { label: "Images",     value: "image" },
  { label: "Videos",     value: "video" },
  { label: "PDFs",       value: "pdf"   },
  { label: "Docs",       value: "doc"   },
  { label: "Sheets",     value: "sheet" },
  { label: "Slides",     value: "slide" },
];

const SORT_OPTIONS = ["Newest", "Oldest", "Name A–Z", "Size"] as const;
type SortOption = typeof SORT_OPTIONS[number];

const { width: SCREEN_W } = Dimensions.get("window");
const FOLDER_CARD_W = (SCREEN_W - 52) / 2;

/* ─── File Row Component ────────────────────────────────── */
function FileRow({
  file,
  onStar,
  onDelete,
  canManage,
}: {
  file: ResourceFile;
  onStar: (id: string) => void;
  onDelete: (id: string, name: string) => void;
  canManage: boolean;
}) {
  const colors = useColors();
  const cfg = FILE_TYPE_CONFIG[file.type];

  return (
    <TouchableOpacity
      style={[styles.fileRow, { backgroundColor: colors.card, borderColor: colors.border }]}
      activeOpacity={0.8}
      onPress={() => { Haptics.selectionAsync(); }}
    >
      {/* Type icon */}
      <View style={[styles.fileIcon, { backgroundColor: cfg.bg }]}>
        <Feather name={cfg.icon} size={20} color={cfg.color} />
      </View>

      {/* Info */}
      <View style={styles.fileInfo}>
        <Text style={[styles.fileName, { color: colors.foreground }]} numberOfLines={1}>
          {file.name}
        </Text>
        <View style={styles.fileMeta}>
          <Text style={[styles.fileMetaText, { color: colors.mutedForeground }]}>{cfg.label}</Text>
          <View style={[styles.metaDot, { backgroundColor: colors.mutedForeground }]} />
          <Text style={[styles.fileMetaText, { color: colors.mutedForeground }]}>{file.size}</Text>
          <View style={[styles.metaDot, { backgroundColor: colors.mutedForeground }]} />
          <Text style={[styles.fileMetaText, { color: colors.mutedForeground }]}>{file.uploadedAt}</Text>
        </View>
        {/* Uploader */}
        <View style={styles.uploaderRow}>
          <View style={[styles.uploaderAvatar, { backgroundColor: file.uploaderColor }]}>
            <Text style={styles.uploaderInitials}>{file.uploaderInitials}</Text>
          </View>
          <Text style={[styles.uploaderName, { color: colors.mutedForeground }]} numberOfLines={1}>
            {file.uploadedBy}
          </Text>
        </View>
      </View>

      {/* Actions */}
      <View style={styles.fileActions}>
        <TouchableOpacity
          onPress={() => { Haptics.selectionAsync(); onStar(file.id); }}
          hitSlop={{ top: 8, right: 8, bottom: 8, left: 8 }}
        >
          <Feather
            name={file.starred ? "star" : "star"}
            size={16}
            color={file.starred ? "#F59E0B" : colors.border}
          />
        </TouchableOpacity>
        {canManage && (
          <TouchableOpacity
            onPress={() => { Haptics.selectionAsync(); onDelete(file.id, file.name); }}
            hitSlop={{ top: 8, right: 8, bottom: 8, left: 8 }}
          >
            <Feather name="more-vertical" size={16} color={colors.mutedForeground} />
          </TouchableOpacity>
        )}
      </View>
    </TouchableOpacity>
  );
}

/* ─── Main Screen ───────────────────────────────────────── */
export default function ResourcesScreen() {
  const colors    = useColors();
  const insets    = useSafeAreaInsets();
  const topPad    = Platform.OS === "web" ? 67 : insets.top;
  const botPad    = Platform.OS === "web" ? 34 : insets.bottom;
  const { isAdmin, isLead } = useUser();
  const canManage = isAdmin || isLead;

  const [files, setFiles]             = useState<ResourceFile[]>(SAMPLE_FILES);
  const [activeFolder, setActiveFolder] = useState<string | null>(null);
  const [search, setSearch]           = useState("");
  const [typeFilter, setTypeFilter]   = useState<FileType | "all">("all");
  const [sortBy, setSortBy]           = useState<SortOption>("Newest");
  const [viewMode, setViewMode]       = useState<"list" | "grid">("list");
  const [showUpload, setShowUpload]   = useState(false);
  const [showSort, setShowSort]       = useState(false);
  const [showStarred, setShowStarred] = useState(false);

  const folder = activeFolder ? FOLDERS.find((f) => f.id === activeFolder) : null;

  const folderFileCounts = useMemo(() =>
    FOLDERS.reduce((acc, f) => {
      acc[f.id] = files.filter((fi) => fi.folderId === f.id).length;
      return acc;
    }, {} as Record<string, number>),
  [files]);

  const folderFiles = useMemo(() => {
    let list = activeFolder
      ? files.filter((f) => f.folderId === activeFolder)
      : showStarred
        ? files.filter((f) => f.starred)
        : files;

    if (search) {
      list = list.filter((f) => f.name.toLowerCase().includes(search.toLowerCase()));
    }
    if (typeFilter !== "all") {
      list = list.filter((f) => f.type === typeFilter);
    }

    switch (sortBy) {
      case "Name A–Z": list = [...list].sort((a, b) => a.name.localeCompare(b.name)); break;
      case "Size":     list = [...list].sort((a, b) => parseFloat(b.size) - parseFloat(a.size)); break;
      case "Oldest":   list = [...list].reverse(); break;
    }
    return list;
  }, [files, activeFolder, search, typeFilter, sortBy, showStarred]);

  const recentFiles = useMemo(() =>
    [...files].slice(0, 6),
  [files]);

  const totalSize = "1.2 GB";

  function toggleStar(id: string) {
    setFiles((prev) => prev.map((f) => f.id === id ? { ...f, starred: !f.starred } : f));
  }

  function handleDelete(id: string, name: string) {
    const doDelete = () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      setFiles((prev) => prev.filter((f) => f.id !== id));
    };
    if (Platform.OS === "web") {
      if (window.confirm(`Remove "${name}"?`)) doDelete();
      return;
    }
    Alert.alert("Remove File", `Remove "${name}" from the drive?`, [
      { text: "Cancel", style: "cancel" },
      { text: "Remove", style: "destructive", onPress: doDelete },
    ]);
  }

  function handleBack() {
    Haptics.selectionAsync();
    setActiveFolder(null);
    setSearch("");
    setTypeFilter("all");
    setShowStarred(false);
  }

  function handleFolderOpen(id: string) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setActiveFolder(id);
    setSearch("");
    setTypeFilter("all");
  }

  const showingFolder = !!activeFolder || showStarred;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* ── Header ── */}
      <View style={[styles.header, { paddingTop: topPad + 12, borderBottomColor: colors.border }]}>
        <View style={styles.headerLeft}>
          {showingFolder ? (
            <TouchableOpacity
              style={[styles.backBtn, { backgroundColor: colors.muted }]}
              onPress={handleBack}
            >
              <Feather name="arrow-left" size={17} color={colors.foreground} />
            </TouchableOpacity>
          ) : (
            <HamburgerButton />
          )}
          <View>
            <Text style={[styles.title, { color: colors.foreground }]}>
              {showStarred ? "Starred" : folder?.name ?? "Resources"}
            </Text>
            <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
              {showingFolder
                ? `${folderFiles.length} item${folderFiles.length !== 1 ? "s" : ""}`
                : `${files.length} files · ${totalSize} used`}
            </Text>
          </View>
        </View>
        <View style={styles.headerRight}>
          {showingFolder && (
            <>
              <TouchableOpacity
                style={[styles.iconBtn, { backgroundColor: colors.muted }]}
                onPress={() => { Haptics.selectionAsync(); setShowSort(true); }}
              >
                <Feather name="sliders" size={15} color={colors.foreground} />
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.iconBtn, { backgroundColor: colors.muted }]}
                onPress={() => { Haptics.selectionAsync(); setViewMode(v => v === "list" ? "grid" : "list"); }}
              >
                <Feather name={viewMode === "list" ? "grid" : "list"} size={15} color={colors.foreground} />
              </TouchableOpacity>
            </>
          )}
          {canManage && (
            <TouchableOpacity
              style={[styles.uploadBtn, { backgroundColor: colors.primary }]}
              onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); setShowUpload(true); }}
            >
              <Feather name="upload" size={15} color="#FFF" />
              {!showingFolder && <Text style={styles.uploadBtnText}>Upload</Text>}
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* ── Search (always visible) ── */}
      <View style={styles.searchWrap}>
        <SearchBar
          value={search}
          onChangeText={setSearch}
          placeholder={showingFolder ? `Search in ${folder?.name ?? "Starred"}…` : "Search all files…"}
        />
      </View>

      {!showingFolder ? (
        /* ══════════ Root Drive View ══════════ */
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: botPad + 32 }}>

          {/* Storage bar */}
          <View style={[styles.storageCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.storageTop}>
              <View style={styles.storageLeft}>
                <View style={[styles.storageIconWrap, { backgroundColor: colors.primary + "22" }]}>
                  <Feather name="hard-drive" size={18} color={colors.primary} />
                </View>
                <View>
                  <Text style={[styles.storageTitle, { color: colors.foreground }]}>CIE Drive</Text>
                  <Text style={[styles.storageSub, { color: colors.mutedForeground }]}>{totalSize} of 5 GB used</Text>
                </View>
              </View>
              <Text style={[styles.storagePct, { color: colors.primary }]}>24%</Text>
            </View>
            <View style={[styles.storageBarBg, { backgroundColor: colors.muted }]}>
              <View style={[styles.storageBarFill, { backgroundColor: colors.primary, width: "24%" }]} />
            </View>
            <View style={styles.storageLegend}>
              {[
                { label: "Media",    color: "#7C3AED", pct: "52%" },
                { label: "Docs",     color: "#DC2626", pct: "28%" },
                { label: "Other",    color: "#F59E0B", pct: "20%" },
              ].map((l) => (
                <View key={l.label} style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: l.color }]} />
                  <Text style={[styles.legendText, { color: colors.mutedForeground }]}>{l.label} {l.pct}</Text>
                </View>
              ))}
            </View>
          </View>

          {/* Quick access chips */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Quick Access</Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.quickChips}>
              <TouchableOpacity
                style={[styles.quickChip, { backgroundColor: showStarred ? colors.primary : colors.muted, borderColor: showStarred ? colors.primary : "transparent" }]}
                onPress={() => { Haptics.selectionAsync(); setShowStarred(true); }}
              >
                <Feather name="star" size={13} color={showStarred ? "#FFF" : "#F59E0B"} />
                <Text style={[styles.quickChipText, { color: showStarred ? "#FFF" : colors.foreground }]}>Starred</Text>
              </TouchableOpacity>
              {TYPE_FILTERS.slice(1).map((t) => (
                <TouchableOpacity
                  key={t.value}
                  style={[styles.quickChip, { backgroundColor: colors.muted }]}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setTypeFilter(t.value as FileType);
                    setShowStarred(true);
                  }}
                >
                  <Feather name={FILE_TYPE_CONFIG[t.value as FileType].icon} size={13} color={FILE_TYPE_CONFIG[t.value as FileType].color} />
                  <Text style={[styles.quickChipText, { color: colors.foreground }]}>{t.label}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Folders grid */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Folders</Text>
            <View style={styles.foldersGrid}>
              {FOLDERS.map((f) => (
                <TouchableOpacity
                  key={f.id}
                  style={[styles.folderCard, { backgroundColor: colors.card, borderColor: colors.border, width: FOLDER_CARD_W }]}
                  onPress={() => handleFolderOpen(f.id)}
                  activeOpacity={0.82}
                >
                  <View style={[styles.folderIconWrap, { backgroundColor: f.bg }]}>
                    <Feather name={f.icon} size={22} color={f.color} />
                  </View>
                  <Text style={[styles.folderName, { color: colors.foreground }]}>{f.name}</Text>
                  <Text style={[styles.folderCount, { color: colors.mutedForeground }]}>
                    {folderFileCounts[f.id] ?? 0} files
                  </Text>
                  <Text style={[styles.folderDesc, { color: colors.mutedForeground }]} numberOfLines={2}>
                    {f.description}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Recent files */}
          <View style={[styles.section, { paddingBottom: 0 }]}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Recent</Text>
              <TouchableOpacity onPress={() => { Haptics.selectionAsync(); setShowStarred(true); }}>
                <Text style={[styles.seeAll, { color: colors.primary }]}>See all</Text>
              </TouchableOpacity>
            </View>
            {recentFiles.map((file) => (
              <FileRow key={file.id} file={file} onStar={toggleStar} onDelete={handleDelete} canManage={canManage} />
            ))}
          </View>
        </ScrollView>
      ) : (
        /* ══════════ Folder / Starred View ══════════ */
        <>
          {/* Type filter chips */}
          <FlatList
            horizontal
            data={TYPE_FILTERS}
            keyExtractor={(t) => t.value}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterChipsContent}
            style={styles.filterChips}
            renderItem={({ item }) => {
              const active = typeFilter === item.value;
              const cfg = item.value !== "all" ? FILE_TYPE_CONFIG[item.value] : null;
              return (
                <TouchableOpacity
                  style={[
                    styles.filterChip,
                    {
                      backgroundColor: active ? colors.primary : colors.card,
                      borderColor:     active ? colors.primary : colors.border,
                    },
                  ]}
                  onPress={() => { Haptics.selectionAsync(); setTypeFilter(item.value); }}
                >
                  {cfg && <Feather name={cfg.icon} size={12} color={active ? "#FFF" : cfg.color} />}
                  <Text style={[styles.filterChipText, { color: active ? "#FFF" : colors.mutedForeground }]}>
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            }}
          />

          {folderFiles.length === 0 ? (
            <View style={styles.emptyFolder}>
              <Feather name="inbox" size={40} color={colors.mutedForeground} style={{ opacity: 0.35 }} />
              <Text style={[styles.emptyTitle, { color: colors.foreground }]}>Nothing here</Text>
              <Text style={[styles.emptyDesc, { color: colors.mutedForeground }]}>
                {search ? "Try a different search term" : "Upload a file to get started"}
              </Text>
            </View>
          ) : viewMode === "list" ? (
            <FlatList
              data={folderFiles}
              keyExtractor={(f) => f.id}
              contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: botPad + 32, gap: 8 }}
              showsVerticalScrollIndicator={false}
              renderItem={({ item }) => (
                <FileRow file={item} onStar={toggleStar} onDelete={handleDelete} canManage={canManage} />
              )}
            />
          ) : (
            /* Grid view */
            <FlatList
              data={folderFiles}
              keyExtractor={(f) => f.id}
              numColumns={2}
              contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: botPad + 32 }}
              columnWrapperStyle={{ gap: 12, marginBottom: 12 }}
              showsVerticalScrollIndicator={false}
              renderItem={({ item }) => {
                const cfg = FILE_TYPE_CONFIG[item.type];
                return (
                  <TouchableOpacity
                    style={[styles.gridCard, { backgroundColor: colors.card, borderColor: colors.border, width: FOLDER_CARD_W }]}
                    onPress={() => Haptics.selectionAsync()}
                    activeOpacity={0.82}
                  >
                    {/* Thumbnail area */}
                    <View style={[styles.gridThumb, { backgroundColor: cfg.bg }]}>
                      <Feather name={cfg.icon} size={32} color={cfg.color} />
                      {item.starred && (
                        <View style={styles.starBadge}>
                          <Feather name="star" size={10} color="#F59E0B" />
                        </View>
                      )}
                    </View>
                    <View style={styles.gridInfo}>
                      <Text style={[styles.gridName, { color: colors.foreground }]} numberOfLines={2}>{item.name}</Text>
                      <Text style={[styles.gridSize, { color: colors.mutedForeground }]}>{item.size} · {item.uploadedAt}</Text>
                    </View>
                  </TouchableOpacity>
                );
              }}
            />
          )}
        </>
      )}

      {/* ── Upload Modal ── */}
      {canManage && (
        <Modal
          visible={showUpload}
          transparent
          animationType="fade"
          onRequestClose={() => setShowUpload(false)}
        >
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={() => setShowUpload(false)}
          >
            <View style={[styles.uploadSheet, { backgroundColor: colors.card }]}>
              <View style={[styles.sheetHandle, { backgroundColor: colors.border }]} />
              <Text style={[styles.sheetTitle, { color: colors.foreground }]}>Upload to CIE Drive</Text>
              <Text style={[styles.sheetSubtitle, { color: colors.mutedForeground }]}>
                {folder ? `Adding to ${folder.name}` : "Choose a destination folder"}
              </Text>

              <View style={styles.uploadOptions}>
                {[
                  { icon: "camera" as const,     label: "Take Photo / Video",  sub: "Use your camera",              color: "#7C3AED", bg: "#EDE9FE" },
                  { icon: "image" as const,      label: "Photo Library",        sub: "Choose existing media",        color: "#1D4ED8", bg: "#DBEAFE" },
                  { icon: "file-text" as const,  label: "Upload Document",      sub: "PDF, Word, Excel, PowerPoint", color: "#DC2626", bg: "#FEE2E2" },
                  { icon: "link" as const,       label: "Add Link",             sub: "Link to external resource",    color: "#B45309", bg: "#FEF3C7" },
                ].map((opt) => (
                  <TouchableOpacity
                    key={opt.label}
                    style={[styles.uploadOption, { borderColor: colors.border }]}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setShowUpload(false);
                      Alert.alert("Coming Soon", "File upload will be available in the next release.");
                    }}
                    activeOpacity={0.82}
                  >
                    <View style={[styles.uploadOptionIcon, { backgroundColor: opt.bg }]}>
                      <Feather name={opt.icon} size={20} color={opt.color} />
                    </View>
                    <View style={styles.uploadOptionText}>
                      <Text style={[styles.uploadOptionLabel, { color: colors.foreground }]}>{opt.label}</Text>
                      <Text style={[styles.uploadOptionSub, { color: colors.mutedForeground }]}>{opt.sub}</Text>
                    </View>
                    <Feather name="chevron-right" size={16} color={colors.mutedForeground} />
                  </TouchableOpacity>
                ))}
              </View>

              <TouchableOpacity
                style={[styles.cancelBtn, { backgroundColor: colors.muted }]}
                onPress={() => setShowUpload(false)}
              >
                <Text style={[styles.cancelBtnText, { color: colors.mutedForeground }]}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </Modal>
      )}

      {/* ── Sort Modal ── */}
      <Modal
        visible={showSort}
        transparent
        animationType="fade"
        onRequestClose={() => setShowSort(false)}
      >
        <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={() => setShowSort(false)}>
          <View style={[styles.sortSheet, { backgroundColor: colors.card }]}>
            <View style={[styles.sheetHandle, { backgroundColor: colors.border }]} />
            <Text style={[styles.sheetTitle, { color: colors.foreground }]}>Sort by</Text>
            {SORT_OPTIONS.map((opt) => (
              <TouchableOpacity
                key={opt}
                style={[styles.sortOption, { borderBottomColor: colors.border }]}
                onPress={() => { Haptics.selectionAsync(); setSortBy(opt); setShowSort(false); }}
              >
                <Text style={[styles.sortOptionText, { color: sortBy === opt ? colors.primary : colors.foreground }]}>
                  {opt}
                </Text>
                {sortBy === opt && <Feather name="check" size={16} color={colors.primary} />}
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

/* ─── Styles ─────────────────────────────────────────────── */
const styles = StyleSheet.create({
  container: { flex: 1 },

  header: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    paddingHorizontal: 20, paddingBottom: 14, borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerLeft:  { flexDirection: "row", alignItems: "center", gap: 12, flex: 1 },
  headerRight: { flexDirection: "row", alignItems: "center", gap: 8 },
  title:       { fontSize: 22, fontFamily: "Inter_700Bold" },
  subtitle:    { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 1 },
  backBtn:     { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  iconBtn:     { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  uploadBtn:   { flexDirection: "row", alignItems: "center", gap: 6, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 9 },
  uploadBtnText:{ color: "#FFF", fontSize: 13, fontFamily: "Inter_600SemiBold" },

  searchWrap: { paddingHorizontal: 20, paddingVertical: 10 },

  /* Root View */
  section:        { paddingHorizontal: 20, paddingTop: 4, paddingBottom: 20 },
  sectionHeader:  { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14 },
  sectionTitle:   { fontSize: 16, fontFamily: "Inter_700Bold" },
  seeAll:         { fontSize: 13, fontFamily: "Inter_500Medium" },

  storageCard: {
    marginHorizontal: 20, marginBottom: 16, borderRadius: 18, borderWidth: 1, padding: 16, gap: 12,
  },
  storageTop:      { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  storageLeft:     { flexDirection: "row", alignItems: "center", gap: 12 },
  storageIconWrap: { width: 42, height: 42, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  storageTitle:    { fontSize: 15, fontFamily: "Inter_700Bold" },
  storageSub:      { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 1 },
  storagePct:      { fontSize: 22, fontFamily: "Inter_700Bold" },
  storageBarBg:    { height: 8, borderRadius: 4, overflow: "hidden" },
  storageBarFill:  { height: "100%", borderRadius: 4 },
  storageLegend:   { flexDirection: "row", gap: 16 },
  legendItem:      { flexDirection: "row", alignItems: "center", gap: 5 },
  legendDot:       { width: 8, height: 8, borderRadius: 4 },
  legendText:      { fontSize: 11, fontFamily: "Inter_400Regular" },

  quickChips:    { gap: 8, paddingBottom: 4 },
  quickChip: {
    flexDirection: "row", alignItems: "center", gap: 6,
    borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8,
  },
  quickChipText: { fontSize: 13, fontFamily: "Inter_500Medium" },

  foldersGrid:    { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  folderCard:     { borderRadius: 18, borderWidth: 1, padding: 16, gap: 6 },
  folderIconWrap: { width: 48, height: 48, borderRadius: 14, alignItems: "center", justifyContent: "center", marginBottom: 4 },
  folderName:     { fontSize: 15, fontFamily: "Inter_700Bold" },
  folderCount:    { fontSize: 11, fontFamily: "Inter_400Regular" },
  folderDesc:     { fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 17, marginTop: 2 },

  /* File Row */
  fileRow: {
    flexDirection: "row", alignItems: "center", gap: 12,
    borderRadius: 14, borderWidth: 1, padding: 12,
  },
  fileIcon:      { width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  fileInfo:      { flex: 1, gap: 3 },
  fileName:      { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  fileMeta:      { flexDirection: "row", alignItems: "center", gap: 5 },
  fileMetaText:  { fontSize: 11, fontFamily: "Inter_400Regular" },
  metaDot:       { width: 3, height: 3, borderRadius: 2, opacity: 0.4 },
  uploaderRow:   { flexDirection: "row", alignItems: "center", gap: 5, marginTop: 2 },
  uploaderAvatar:{ width: 16, height: 16, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  uploaderInitials:{ color: "#FFF", fontSize: 7, fontFamily: "Inter_700Bold" },
  uploaderName:  { fontSize: 11, fontFamily: "Inter_400Regular" },
  fileActions:   { alignItems: "center", gap: 12 },

  /* Grid card */
  gridCard:      { borderRadius: 16, borderWidth: 1, overflow: "hidden" },
  gridThumb:     { height: 100, alignItems: "center", justifyContent: "center" },
  starBadge:     { position: "absolute", top: 6, right: 6 },
  gridInfo:      { padding: 10, gap: 3 },
  gridName:      { fontSize: 12, fontFamily: "Inter_600SemiBold", lineHeight: 17 },
  gridSize:      { fontSize: 10, fontFamily: "Inter_400Regular" },

  /* Folder / Starred */
  filterChips:       { flexGrow: 0, marginBottom: 4 },
  filterChipsContent:{ paddingHorizontal: 20, gap: 8, paddingVertical: 4 },
  filterChip: {
    flexDirection: "row", alignItems: "center", gap: 5,
    borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6, borderWidth: 1,
  },
  filterChipText: { fontSize: 12, fontFamily: "Inter_500Medium" },

  emptyFolder: { flex: 1, alignItems: "center", justifyContent: "center", gap: 10 },
  emptyTitle:  { fontSize: 18, fontFamily: "Inter_600SemiBold" },
  emptyDesc:   { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", paddingHorizontal: 40 },

  /* Modals */
  modalBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "flex-end" },
  uploadSheet:   { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 36, gap: 14 },
  sortSheet:     { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 36, gap: 8 },
  sheetHandle:   { width: 40, height: 4, borderRadius: 2, alignSelf: "center", marginBottom: 4 },
  sheetTitle:    { fontSize: 18, fontFamily: "Inter_700Bold" },
  sheetSubtitle: { fontSize: 13, fontFamily: "Inter_400Regular" },

  uploadOptions: { gap: 10 },
  uploadOption: {
    flexDirection: "row", alignItems: "center", gap: 14,
    borderRadius: 14, borderWidth: 1, padding: 14,
  },
  uploadOptionIcon: { width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  uploadOptionText: { flex: 1 },
  uploadOptionLabel:{ fontSize: 15, fontFamily: "Inter_600SemiBold" },
  uploadOptionSub:  { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },

  cancelBtn:     { borderRadius: 14, paddingVertical: 14, alignItems: "center", marginTop: 4 },
  cancelBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },

  sortOption: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sortOptionText: { fontSize: 15, fontFamily: "Inter_500Medium" },
});
