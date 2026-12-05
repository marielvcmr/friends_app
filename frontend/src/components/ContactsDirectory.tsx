// -c contactsDirectory
import React, { useMemo, useRef, type ComponentRef } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import type { ChatParticipant, ChatSummary } from '@/api';
import { colors, radii, spacing } from '@/styles/theme';
import { SearchBar } from './SearchBar';
import { UserIcon } from './UserIcon';

const ALPHABET = [
  'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M',
  'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z',
  '#',
] as const;

interface ContactSection {
  letter: string;
  items: ChatSummary[];
}

function getSectionLetter(name: string): string {
  const first = name
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .charAt(0)
    .toUpperCase();
  if (first >= 'A' && first <= 'Z') {
    return first;
  }
  return '#';
}

export interface ContactsDirectoryProps {
  contacts: ChatSummary[];
  mainUser: ChatParticipant;
  searchQuery: string;
  onChangeSearch: (query: string) => void;
  onSelectContact: (chat: ChatSummary) => void;
  onPressMyCard?: () => void;
  style?: StyleProp<ViewStyle>;
}

export function ContactsDirectory({
  contacts,
  mainUser,
  searchQuery,
  onChangeSearch,
  onSelectContact,
  onPressMyCard,
  style,
}: ContactsDirectoryProps) {
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const sectionOffsetsRef = useRef<Record<string, number>>({});

  const filteredContacts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const list = query
      ? contacts.filter((chat) => {
          const fullName =
            `${chat.peer.name} ${chat.peer.lastName}`.toLowerCase();
          return (
            fullName.includes(query) ||
            chat.peer.name.toLowerCase().includes(query) ||
            chat.peer.lastName.toLowerCase().includes(query) ||
            chat.peer.username.toLowerCase().includes(query)
          );
        })
      : contacts;

    return [...list].sort((a, b) => {
      const nameA = `${a.peer.name} ${a.peer.lastName}`.trim();
      const nameB = `${b.peer.name} ${b.peer.lastName}`.trim();
      return nameA.localeCompare(nameB, undefined, { sensitivity: 'base' });
    });
  }, [contacts, searchQuery]);

  const sections = useMemo<ContactSection[]>(() => {
    const map = new Map<string, ChatSummary[]>();
    for (const contact of filteredContacts) {
      const letter = getSectionLetter(
        `${contact.peer.name} ${contact.peer.lastName}`
      );
      const existing = map.get(letter);
      if (existing) {
        existing.push(contact);
      } else {
        map.set(letter, [contact]);
      }
    }

    return ALPHABET.filter((letter) => map.has(letter)).map((letter) => ({
      letter,
      items: map.get(letter)!,
    }));
  }, [filteredContacts]);

  const activeLetters = useMemo(
    () => new Set(sections.map((section) => section.letter)),
    [sections]
  );

  const handleJumpToLetter = (letter: string) => {
    const y = sectionOffsetsRef.current[letter];
    if (typeof y === 'number') {
      scrollRef.current?.scrollTo({ y, animated: true });
    }
  };

  const hasSearch = searchQuery.trim().length > 0;

  return (
    <View style={[styles.container, style]}>
      <View style={styles.searchWrap}>
        <SearchBar
          value={searchQuery}
          onChangeText={onChangeSearch}
          placeholder="Search"
        />
      </View>

      <View style={styles.listStage}>
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* My Card Row (iOS Contacts style) */}
          {!hasSearch && mainUser.name ? (
            <Pressable
              onPress={onPressMyCard}
              disabled={!onPressMyCard}
              accessibilityRole="button"
              accessibilityLabel="Open my profile card"
              style={({ pressed }) => [
                styles.myCardRow,
                pressed && onPressMyCard && styles.rowPressed,
              ]}
            >
              <UserIcon
                firstName={mainUser.name}
                lastName={mainUser.lastName}
                color={mainUser.avatarColor}
                mediaId={mainUser.avatarMediaId}
                size={52}
              />
              <View style={styles.myCardText}>
                <Text style={styles.myCardName} numberOfLines={1}>
                  {mainUser.name} {mainUser.lastName}
                </Text>
                <Text style={styles.myCardSubtitle}>My Card</Text>
              </View>
            </Pressable>
          ) : null}

          {sections.length > 0 ? (
            sections.map((section) => (
              <View
                key={section.letter}
                onLayout={(event) => {
                  sectionOffsetsRef.current[section.letter] =
                    event.nativeEvent.layout.y;
                }}
              >
                {/* Alphabetical sticky-style grey bar */}
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionLetter}>{section.letter}</Text>
                </View>

                <View style={styles.sectionRows}>
                  {section.items.map((chat, idx) => {
                    const isLast = idx === section.items.length - 1;
                    return (
                      <Pressable
                        key={chat._id}
                        onPress={() => onSelectContact(chat)}
                        accessibilityRole="button"
                        accessibilityLabel={`Chat with ${chat.peer.name} ${chat.peer.lastName}`}
                        style={({ pressed }) => [
                          styles.contactRow,
                          pressed && styles.rowPressed,
                        ]}
                      >
                        <UserIcon
                          firstName={chat.peer.name}
                          lastName={chat.peer.lastName}
                          color={chat.peer.avatarColor}
                          mediaId={chat.peer.avatarMediaId}
                          size={38}
                        />
                        <View
                          style={[
                            styles.contactContent,
                            !isLast && styles.contactDivider,
                          ]}
                        >
                          <Text style={styles.contactName} numberOfLines={1}>
                            {chat.peer.name}{' '}
                            <Text style={styles.contactLastName}>
                              {chat.peer.lastName}
                            </Text>
                          </Text>
                          <Text style={styles.contactHandle} numberOfLines={1}>
                            @{chat.peer.username}
                          </Text>
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ))
          ) : (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyTitle}>
                {hasSearch ? 'No contacts found' : 'No friends yet'}
              </Text>
              <Text style={styles.emptySubtitle}>
                {hasSearch
                  ? 'Try searching with a different name or username.'
                  : 'Add friends from Explore to see them in your contacts.'}
              </Text>
            </View>
          )}
        </ScrollView>

        {/* Right-edge A–Z jump index rail */}
        {sections.length > 0 ? (
          <View style={styles.indexRail} pointerEvents="box-none">
            {ALPHABET.map((letter) => {
              const enabled = activeLetters.has(letter);
              return (
                <Pressable
                  key={letter}
                  onPress={() => enabled && handleJumpToLetter(letter)}
                  disabled={!enabled}
                  hitSlop={4}
                  accessibilityRole="button"
                  accessibilityLabel={`Jump to ${letter}`}
                  style={styles.indexLetterBtn}
                >
                  <Text
                    style={[
                      styles.indexLetter,
                      enabled
                        ? styles.indexLetterActive
                        : styles.indexLetterMuted,
                    ]}
                  >
                    {letter}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  searchWrap: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: '#ECEAE4',
  },
  listStage: {
    flex: 1,
    position: 'relative',
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: spacing.xxl,
  },
  myCardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md + 2,
    backgroundColor: colors.surface,
  },
  myCardText: {
    flex: 1,
    gap: 2,
  },
  myCardName: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },
  myCardSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  sectionHeader: {
    backgroundColor: '#F3F2EE',
    paddingHorizontal: spacing.lg,
    paddingVertical: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: '#E5E3DC',
  },
  sectionLetter: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  sectionRows: {
    backgroundColor: colors.surface,
    paddingRight: 24,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: spacing.lg,
    gap: spacing.md,
    backgroundColor: colors.surface,
  },
  rowPressed: {
    backgroundColor: colors.background,
  },
  contactContent: {
    flex: 1,
    paddingVertical: spacing.md,
    paddingRight: spacing.md,
    gap: 1,
  },
  contactDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E6E4DF',
  },
  contactName: {
    fontSize: 16,
    fontWeight: '400',
    color: colors.textPrimary,
  },
  contactLastName: {
    fontWeight: '700',
    color: colors.textPrimary,
  },
  contactHandle: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  indexRail: {
    position: 'absolute',
    right: 4,
    top: spacing.sm,
    bottom: spacing.sm,
    justifyContent: 'center',
    alignItems: 'center',
    width: 20,
  },
  indexLetterBtn: {
    paddingVertical: 0.5,
    paddingHorizontal: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  indexLetter: {
    fontSize: 10,
    fontWeight: '700',
    lineHeight: 13,
  },
  indexLetterActive: {
    color: colors.primary,
  },
  indexLetterMuted: {
    color: '#C7C5CE',
  },
  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xxl,
    gap: spacing.xs + 2,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.textPrimary,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});
