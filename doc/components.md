# Components Reference

All components are imported from `@telefonica/mistica`. Before using any component, you should **always** read
the definition .d.ts files located in `node_modules` so you have all the props and JSDoc context.

```tsx
import {ButtonPrimary, Stack, Text2, ...} from '@telefonica/mistica';
```

## Buttons

### Button variants

| Component          | Usage                     |
| ------------------ | ------------------------- |
| `ButtonPrimary`    | Primary action            |
| `ButtonSecondary`  | Secondary action          |
| `ButtonDanger`     | Destructive action        |
| `ButtonLink`       | Link-styled button        |
| `ButtonLinkDanger` | Danger link-styled button |

### Button interaction props (mutually exclusive)

- `onPress={() => {}}` -- click handler
- `href="https://..."` -- external link (add `newTab` for target blank)
- `to="/path"` -- client-side navigation (uses configured Link component)
- `submit` -- form submit button (use inside `<Form>`)

### Button common props

- `small` -- smaller size
- `disabled` -- disabled state
- `showSpinner` / `loadingText` -- loading state
- `StartIcon` / `EndIcon` -- icon components
- `trackingEvent` -- analytics event
- `trackEvent` -- default analytics tracking

```tsx
<ButtonPrimary onPress={() => console.log('clicked')}>Action</ButtonPrimary>
<ButtonSecondary href="https://example.com" newTab>Open link</ButtonSecondary>
<ButtonPrimary submit>Submit form</ButtonPrimary>
<ButtonPrimary small StartIcon={IconSearchRegular} onPress={() => {}}>Search</ButtonPrimary>
```

### ButtonGroup

Groups up to 3 buttons (primary + secondary + link):

```tsx
<ButtonGroup
  primaryButton={<ButtonPrimary onPress={() => {}}>Primary</ButtonPrimary>}
  secondaryButton={<ButtonSecondary onPress={() => {}}>Secondary</ButtonSecondary>}
  link={<ButtonLink onPress={() => {}}>Link</ButtonLink>}
/>
```

### ButtonLayout

Positions a primary and optional secondary button:

```tsx
<ButtonLayout
  primaryButton={<ButtonPrimary onPress={() => {}}>Continue</ButtonPrimary>}
  secondaryButton={<ButtonSecondary onPress={() => {}}>Cancel</ButtonSecondary>}
/>
```

### IconButton / ToggleIconButton

```tsx
<IconButton
  aria-label="Search"
  onPress={() => {}}
  Icon={IconSearchRegular}
/>

<ToggleIconButton
  checkedProps={{Icon: IconHeartFilled, 'aria-label': 'Remove from favorites'}}
  uncheckedProps={{Icon: IconHeartRegular, 'aria-label': 'Add to favorites'}}
  checked={isFavorite}
  onChange={setIsFavorite}
/>
```

## Pagination

Use `Pagination` to navigate through a finite number of pages. It can be uncontrolled with `defaultPage` or
controlled with `currentPage` and `onChange`.

```tsx
<Pagination totalPages={20} defaultPage={1} />
```

```tsx
const [page, setPage] = React.useState(1);

<Pagination totalPages={20} currentPage={page} onChange={setPage} />;
```

Common props:

- `surroundingPageCount` -- number of pages shown around the current page. Defaults to `1`.
- `hidePageList` -- hides page numbers and keeps only previous/next controls.
- `hideNavigationControls` -- hides previous/next controls and keeps only page numbers.
- `mode="iconOnly"` -- renders previous/next as icon buttons.
- `navLeftLabel` / `navRightLabel` -- custom labels for previous/next controls.

## Text and Titles

> 💡 **Centering text uses two complementary props:** [`<Align x="center">`](./layout.md#align) positions the
> `Text*` / `Title*` element within its parent; `textAlign="center"` (on `Text*`) aligns the content _within_
> the element. For a short single-line label, `Align` alone is enough. For multi-line text that should also
> have each wrapped line centered, use both. `Title*` does not accept `textAlign`.
>
> ```tsx
> // Single-line label — Align alone
> <Align x="center">
>   <Text4>Sonido</Text4>
> </Align>
>
> // Multi-line description — Align positions the element, textAlign centers the lines
> <Align x="center">
>   <Text2 regular textAlign="center">
>     Movistar te garantiza la mejor calidad de conexión de banda ancha del mercado.
>   </Text2>
> </Align>
> ```

### Text components

`Text1` through `Text10` render text at progressively larger sizes. `Text1`-`Text4` accept a `weight` prop.

Common props: `color`, `truncate`, `textAlign`, `as` (HTML tag), `wordBreak`, `decoration`, `transform`.

```tsx
<Text2 regular>Regular body text</Text2>
<Text2 medium>Medium body text</Text2>
<Text3 light color={skinVars.colors.textSecondary}>Light secondary text</Text3>
<Text5>Large display text</Text5>
```

### Title components

`Title1` through `Title4`. Accept `as` (heading level), `right` (right-side content), `id`.

```tsx
<Title1 as="h1">Page Title</Title1>
<Title2 as="h2" right={<ButtonLink small onPress={() => {}}>See all</ButtonLink>}>Section</Title2>
```

### TextLink

```tsx
<TextLink href="https://example.com">External link</TextLink>
<TextLink to="/page">Internal link</TextLink>
<TextLink onPress={() => {}}>Clickable text</TextLink>
```

## Cards

All cards support touchable props (`onPress`, `href`, `to`), buttons (`buttonPrimary`, `buttonSecondary`,
`buttonLink`), and content props (`headline`, `pretitle`, `title`, `subtitle`, `description`, `slot`).

### Card selection

Use `checkbox`, `switch`, or `radioValue` to make a card selectable. The selector appears in the top-right
corner, and the card body becomes the interaction target. It exposes the control's role and checked state,
supports Space, and preserves arrow navigation for radios inside a `RadioGroup`. AdvancedDataCard supports the
same selection props.

These props are mutually exclusive with each other and with `selected`, `onPress`, `href`, `to`, top actions
and dismiss. Footer actions remain independent.

```tsx
<DataCard title="Notifications" switch={{name: 'notifications', defaultValue: true}} />
<DataCard title="Option" checkbox={{name: 'option'}} />
<RadioGroup name="options" defaultValue="first">
  <DataCard title="First option" radioValue="first" />
  <DataCard title="Second option" radioValue="second" />
</RadioGroup>
```

Checkbox and switch configurations support `name`, `value`, `defaultValue`, `onChange` and `disabled`.
Controls placed in `slot` or `footerSlot` remain independent and do not automatically select the card.

Use `selected` to control the outline from a custom control or an external action. It cannot be combined with
the built-in selector props. It does not change the card's existing interaction, actions or video behavior,
and can be used with or without `onPress`. The outline uses the card variant.

```tsx
<DataCard
  title="Custom selection"
  selected={selected}
  slot={<Checkbox name="custom-selection" checked={selected} onChange={setSelected}>Select card</Checkbox>}
/>
<DataCard title="Favorite" selected={favorite} slot={customFavoriteControl} />
```

### DataCard

General-purpose card for data display. Supports `size`: `'default'`, `'snap'`, `'display'`.

```tsx
<DataCard
  asset={
    <Circle backgroundColor={skinVars.colors.brandLow} size={40}>
      <IconShopRegular color={skinVars.colors.brand} />
    </Circle>
  }
  headline={<Tag type="promo">Promo</Tag>}
  title="Card title"
  subtitle="Subtitle"
  description="Description text"
  buttonPrimary={
    <ButtonPrimary small onPress={() => {}}>
      Action
    </ButtonPrimary>
  }
  buttonLink={
    <ButtonLink small onPress={() => {}}>
      Link
    </ButtonLink>
  }
/>
```

### MediaCard

Card with image or video media. Supports `mediaPosition`: `'top'`, `'left'`, `'right'`.

```tsx
<MediaCard
  imageSrc="https://example.com/image.jpg"
  mediaAspectRatio="16:9"
  headline={<Tag type="active">Active</Tag>}
  pretitle="Pretitle"
  title="Media card title"
  description="Description"
  buttonPrimary={
    <ButtonPrimary small onPress={() => {}}>
      Action
    </ButtonPrimary>
  }
/>
```

### CoverCard

Full-bleed image/video background card. Supports `size`: `'default'`, `'display'`.

```tsx
<CoverCard
  imageSrc="https://example.com/cover.jpg"
  headline={<Tag type="promo">Featured</Tag>}
  title="Cover card title"
  description="Description"
  buttonPrimary={
    <ButtonPrimary small onPress={() => {}}>
      Action
    </ButtonPrimary>
  }
/>
```

### NakedCard

Card without container background. Supports `size`: `'default'`, `'snap'`.

```tsx
<NakedCard
  imageSrc="https://example.com/image.jpg"
  mediaAspectRatio="16:9"
  title="Naked card"
  description="Description"
/>
```

### Card in carousels and grids

```tsx
<Carousel
  itemsPerPage={{mobile: 1, tablet: 2, desktop: 3}}
  items={[
    <DataCard key="1" title="Card 1" description="Desc" />,
    <DataCard key="2" title="Card 2" description="Desc" />,
    <DataCard key="3" title="Card 3" description="Desc" />,
  ]}
/>
```

## Lists

### RowList / Row (unbounded)

```tsx
<RowList>
  <Row
    asset={
      <Circle backgroundColor={skinVars.colors.brandLow} size={40}>
        <IconMobileDeviceRegular color={skinVars.colors.brand} />
      </Circle>
    }
    title="Row title"
    description="Description"
    onPress={() => {}}
  />
  <Row title="Simple row" href="https://example.com" />
  <Row title="Row with badge" badge={3} onPress={() => {}} />
</RowList>
```

### BoxedRowList / BoxedRow (boxed container)

Same API as RowList/Row but rendered inside a boxed container.

```tsx
<BoxedRowList>
  <BoxedRow title="Boxed row" description="In a container" onPress={() => {}} />
</BoxedRowList>
```

### Row variants

Rows support different right-side controls:

```tsx
<Row title="With switch" switch={{defaultValue: false, onChange: (v) => {}}} />
<Row title="With checkbox" checkbox={{defaultValue: false, onChange: (v) => {}}} />
<Row title="With radio" radioValue="option1" /> {/* Inside RadioGroup */}
<Row title="With chevron" onPress={() => {}} /> {/* Auto chevron on press/href/to */}
<Row title="With icon button" iconButton={{Icon: IconTrashCanRegular, onPress: () => {}, 'aria-label': 'Delete'}} />
<Row title="Custom right" right={<Text2 regular color={skinVars.colors.textSecondary}>Detail</Text2>} />
```

### UnorderedList / OrderedList

```tsx
<UnorderedList>
  <ListItem>First item</ListItem>
  <ListItem>Second item</ListItem>
</UnorderedList>
```

## Navigation

### MainNavigationBar

Full app navigation with logo, sections, burger menu on mobile:

```tsx
<MainNavigationBar
  selectedIndex={0}
  sections={[
    {title: 'Home', onPress: () => {}},
    {
      title: 'Products',
      onPress: () => {},
      menu: {
        columns: [{title: 'Category', items: [{title: 'Item 1', onPress: () => {}}]}],
      },
    },
  ]}
  right={
    <NavigationBarActionGroup>
      <NavigationBarAction aria-label="Profile" onPress={() => {}}>
        <Avatar size={32} initials="JD" />
      </NavigationBarAction>
    </NavigationBarActionGroup>
  }
/>
```

### NavigationBar

Simple navigation bar with back button:

```tsx
<NavigationBar
  onBack={() => navigate(-1)}
  title="Page Title"
  right={
    <NavigationBarActionGroup>
      <NavigationBarAction aria-label="Search" onPress={() => {}}>
        <IconSearchRegular color="currentColor" />
      </NavigationBarAction>
    </NavigationBarActionGroup>
  }
/>
```

### FunnelNavigationBar

For step-by-step flows:

```tsx
<FunnelNavigationBar
  right={
    <NavigationBarActionGroup>
      <NavigationBarAction aria-label="Close" onPress={() => {}}>
        <IconCloseRegular color="currentColor" />
      </NavigationBarAction>
    </NavigationBarActionGroup>
  }
/>
```

### Tabs

```tsx
const [selectedIndex, setSelectedIndex] = React.useState(0);

<Tabs
  selectedIndex={selectedIndex}
  onChange={setSelectedIndex}
  tabs={[{text: 'Tab 1'}, {text: 'Tab 2', Icon: IconSettingsRegular}]}
/>;
```

### NavigationBreadcrumbs

```tsx
<NavigationBreadcrumbs
  title="Current Page"
  breadcrumbs={[
    {title: 'Home', url: '/'},
    {title: 'Section', url: '/section'},
  ]}
/>
```

## Headers

### Header + HeaderLayout

```tsx
<HeaderLayout
  variant="brand"
  breadcrumbs={<NavigationBreadcrumbs title="Page" breadcrumbs={[{title: 'Home', url: '/'}]} />}
  header={
    <Header
      headline={<Tag type="promo">New</Tag>}
      pretitle="Section"
      title="Page Title"
      description="Page description text"
    />
  }
  slot={<Placeholder />}
  sideBySideSlotOnDesktop
/>
```

### MainSectionHeader + MainSectionHeaderLayout

```tsx
<MainSectionHeaderLayout>
  <MainSectionHeader
    title="Section Title"
    description="Section description"
    button={<ButtonPrimary onPress={() => {}}>Action</ButtonPrimary>}
  />
</MainSectionHeaderLayout>
```

## Feedback

### FeedbackScreen variants

```tsx
<SuccessFeedbackScreen
  title="Payment completed"
  description="Your payment was processed successfully"
  primaryButton={<ButtonPrimary onPress={() => {}}>Continue</ButtonPrimary>}
/>

<ErrorFeedbackScreen
  title="Something went wrong"
  description="Please try again later"
  errorReference="Error: 5001"
  primaryButton={<ButtonPrimary onPress={() => {}}>Retry</ButtonPrimary>}
/>

<InfoFeedbackScreen
  title="Information"
  description="Informational message"
  primaryButton={<ButtonPrimary onPress={() => {}}>Got it</ButtonPrimary>}
/>
```

### Dialogs (imperative)

```tsx
import {alert, confirm, useDialog} from '@telefonica/mistica';

// Simple alert
alert({title: 'Title', message: 'Message', acceptText: 'OK'});

// Confirm dialog
confirm({title: 'Confirm?', message: 'Are you sure?', acceptText: 'Yes', cancelText: 'No'});

// Rich dialog via hook
const {dialog} = useDialog();
dialog({
  title: 'Title',
  subtitle: 'Subtitle',
  message: 'Message',
  slot: <Placeholder />,
  acceptText: 'Accept',
  cancelText: 'Cancel',
});
```

### Snackbar

Use `position` on `<Snackbar>` or in `openSnackbar` to place a desktop web snackbar at `bottom-center`,
`bottom-left`, `bottom-right`, `top-center`, `top-left`, or `top-right`. Set `defaultSnackbarPosition` in the
`ThemeContextProvider` theme to choose a default for the application. An explicit `position` takes precedence
over that setting, and the library default is `bottom-center`. On desktop, the snackbar sits 40 px from each
edge it is anchored to. On mobile and tablet, it always spans the available width at the bottom with 8 px side
margins.

```tsx
const {openSnackbar} = useSnackbar();

openSnackbar({
  message: 'Item saved',
  type: 'INFORMATIVE',
  position: 'top-right',
  buttonText: 'Undo',
  withDismiss: true,
});
```

## Empty states

```tsx
<EmptyState
  largeImageUrl="https://example.com/empty.png"
  title="No results found"
  description="Try a different search term"
  button={<ButtonPrimary onPress={() => {}}>Search again</ButtonPrimary>}
/>

<EmptyStateCard
  asset={<IconBoxLight size="100%" color={skinVars.colors.brand} />}
  title="Empty section"
  description="Nothing here yet"
  button={<ButtonPrimary small onPress={() => {}}>Add item</ButtonPrimary>}
/>
```

## Loading states

### Skeletons

```tsx
<SkeletonLine width="60%" />          {/* Single line placeholder */}
<SkeletonText />                       {/* Multi-line paragraph placeholder */}
<SkeletonCircle size={48} />           {/* Circle placeholder (avatar) */}
<SkeletonRow />                        {/* Circle + line (list item) */}
<SkeletonRectangle width={200} height={150} />  {/* Rectangle placeholder */}
```

### LoadingScreen / BrandLoadingScreen

```tsx
<LoadingScreen />
<BrandLoadingScreen texts={['Loading...', 'Almost there...', 'Ready!']} />
```

### Spinner

```tsx
<Spinner size={24} />
```

## Other components

### Tag

```tsx
<Tag type="promo">Promo</Tag>
<Tag type="success" Icon={IconCheckRegular}>Success</Tag>
<Tag type="error" small>Error</Tag>
```

Types: `'promo'`, `'info'`, `'active'`, `'inactive'`, `'success'`, `'warning'`, `'error'`.

### Chip

```tsx
<Chip onClose={() => {}}>Closeable chip</Chip>
<Chip active>Active toggle</Chip>
<Chip Icon={IconFilterRegular} onPress={() => {}}>Filter</Chip>
```

### Badge

```tsx
<Badge value={3}>
  <IconBellRegular />
</Badge>
```

### Callout

```tsx
<Callout
  title="Important notice"
  description="This is a callout message"
  asset={<IconInfoRegular color={skinVars.colors.brand} />}
  button={
    <ButtonPrimary small onPress={() => {}}>
      Action
    </ButtonPrimary>
  }
  onClose={() => {}}
/>
```

### Message

Use `Message` for incoming and outgoing messages in a conversation:

```tsx
<Stack space={16}>
  <Message
    type="incoming"
    asset={<Avatar size={40} initials="JD" />}
    senderName="John"
    contentText="Can we confirm the visit?"
    timestamp="16:45"
  />
  <Message type="outgoing" contentText="Yes, see you tomorrow." timestamp="16:46" />
</Stack>
```

Common props:

- `type` -- required; `'incoming'` or `'outgoing'`
- `contentText` -- message text; use `contentSlot` for custom content
- `senderName` / `timestamp` -- sender name and time; `senderNameLabel` / `timestampLabel` provide accessible
  labels
- `asset` -- optional asset, such as a 40px `Avatar`; interactive assets require both `onAssetPress` and
  `assetLabel`
- `position` -- `'standalone'` (default), `'first'`, `'middle'`, or `'last'` to shape grouped message bubbles
- `boxed` -- defaults to `true`; set to `false` to remove the bubble background
- `maxWidth` -- maximum width including the asset and side actions; defaults to `'80%'`
- `footerSlot` / `sideSlot` -- custom content below or beside the message content
- `actions` -- up to two icon button actions, each with an `Icon`, an accessible label and an interaction
  handler
- `actionsPosition` -- `'footer'` (default) or `'side'`
- `error` / `errorMessage` -- set `error` and provide `errorMessage` to show delivery failure feedback
- `onPress` -- message interaction handler, for example to retry sending a failed message

Keep grouped messages together with a smaller gap:

```tsx
<Stack space={4}>
  <Message type="incoming" contentText="Hello!" position="first" senderName="John" />
  <Message type="incoming" contentText="Are you available tomorrow?" position="middle" />
  <Message type="incoming" contentText="Let me know." position="last" timestamp="16:45" />
</Stack>
```

Handle delivery errors with application state:

```tsx
const [sent, setSent] = React.useState(false);

sent ? (
  <Message type="outgoing" contentText="Tomorrow works for me." timestamp="16:46" />
) : (
  <Message
    type="outgoing"
    contentText="Tomorrow works for me."
    error
    errorMessage="Not sent. Press to retry."
    onPress={() => setSent(true)}
  />
);
```

### Hero

```tsx
<Hero
  background="brand"
  media={<Image src="https://example.com/hero.jpg" aspectRatio="16:9" />}
  headline={<Tag type="promo">New</Tag>}
  pretitle="Welcome"
  title="Hero Title"
  description="Hero description"
  button={<ButtonPrimary onPress={() => {}}>Get started</ButtonPrimary>}
  desktopMediaPosition="right"
/>
```

### Carousel / Slideshow

```tsx
<Carousel
  itemsPerPage={{mobile: 1, tablet: 2, desktop: 3}}
  withBullets
  items={cards.map((card, i) => <DataCard key={i} {...card} />)}
/>

<Slideshow
  withBullets
  autoplay={{time: 5000, loop: true}}
  items={slides}
/>
```

### Avatar

```tsx
<Avatar size={64} src="https://example.com/avatar.jpg" />
<Avatar size={40} initials="JD" />
<Badge value={3}><Avatar size={40} initials="ML" /></Badge>
```

### Image / Video

```tsx
<Image src="https://example.com/photo.jpg" aspectRatio="16:9" />
<Image src="https://example.com/avatar.jpg" circular width={100} />
<Video src="https://example.com/video.mp4" aspectRatio="16:9" />
```

### Divider

```tsx
<Divider /> {/* Adapts to current variant context */}
```

### Tooltip / Popover

```tsx
<Tooltip target={<IconButton Icon={IconInfoRegular} aria-label="Info" />}>
  Tooltip content
</Tooltip>

<Popover
  target={<IconButton Icon={IconInfoRegular} aria-label="Info" />}
  title="Title"
  description="Description"
/>
```

### Timer / TextTimer

```tsx
<Timer dateTime={new Date(Date.now() + 3600000)} />
<TextTimer dateTime={new Date(Date.now() + 3600000)}>Time left:</TextTimer>
```

### ProgressBar / Stepper

```tsx
<ProgressBar progressPercent={60} />
<ProgressBarStepped currentStep={2} steps={4} />
<Stepper currentIndex={1} steps={['Cart', 'Shipping', 'Payment', 'Done']} />
```

### Meter / Rating

```tsx
<Meter value={75} max={100} />
<Rating value={4} max={5} />
<InfoRating value={4.5} count={128} />
```

### Timeline

```tsx
<Timeline>
  <TimelineItem title="Step 1" description="Completed" asset="1" status="done" />
  <TimelineItem title="Step 2" description="In progress" asset="2" status="active" />
  <TimelineItem title="Step 3" description="Pending" asset="3" status="inactive" />
</Timeline>
```

### Table

```tsx
<Table
  heading={['Name', 'Email', 'Status']}
  content={[
    ['John Doe', 'john@example.com', <Tag type="active">Active</Tag>],
    ['Jane Smith', 'jane@example.com', <Tag type="inactive">Inactive</Tag>],
  ]}
/>
```

Heading items can also be objects with a `title` and a `slot`, rendered next to the title:

```tsx
<Table
  heading={['Name', {title: 'Status', slot: <Tooltip description="Account status" target={...} />}]}
  content={[['John Doe', <Tag type="active">Active</Tag>]]}
/>
```

With `responsive="collapse-rows"`, every card renders its own copy of the slot next to the column label. In
unit tests, scope the queries for the slot to a `columnheader` or a `row` with `within(...)`.

The Table gives the sort and filter controls, but it never sorts or filters the rows: it shows `content` in
the order it receives it. The product (or its server, for paginated data) sorts and filters `content`.

With `sort` or `renderFilter`, every row of `content` needs a stable and unique `id`:
`{id: 'order-42', cells: [...]}`. React uses it as the key of the row, so the state inside the cells (a
checked box, the focus) stays with its row when the product reorders or filters the rows.

Sorting: a heading item with `sortable: true` gets a sort control, and the Table needs `sort` and
`onSortChange`. A press goes ascending, descending, unsorted (`null`). Start with a value for a default sort:

```tsx
const [sort, setSort] = React.useState<TableSort | null>({column: 1, direction: 'ascending'});

<Table
  heading={['Name', {title: 'Date', sortable: true, sortTooltip: true}]}
  sort={sort}
  onSortChange={setSort} // next press: {column: 1, direction: 'descending'}, then null
  headerControlsDisabled={isLoading} // disables the sort and filter controls while the rows load
  content={rowsSortedByTheProduct}
/>;
```

A sortable column with a node title (for example an icon and a text) needs `columnName`, the name of the
column in words for the announcement. `sortLabels` changes the words of the directions, for example
`{ascending: 'de menor a mayor', descending: 'de mayor a menor'}`.

What screen readers hear:

- On the sort control, the next action as a hint, with or without `sortTooltip`: "Pulsa para ordenar
  ascendente". The visible tooltip says "Ordenar ascendente".
- After a press, the new state and then the next action: "Ordenado por Calorías, en orden ascendente. Pulsa
  para ordenar descendente". A sort from outside the Table says only the state.
- When they enter a sorted Table, its current order: "Ordenado por Calorías, en orden ascendente".

Filtering: a heading item with `filter` gets a filter trigger, and the Table needs `renderFilter`, which
decides what the trigger opens. Pass `renderTrigger` to a Menu as its `renderTarget`, or call it with
`onPress` for a Drawer or a Dialog:

```tsx
<Table
  heading={['Name', {title: 'Status', filter: {'aria-label': 'Filter status', active: !!status}}]}
  renderFilter={({column, renderTrigger}) =>
    column === 1 ? (
      <Menu renderTarget={renderTrigger} renderMenu={...} />
    ) : (
      // column is undefined for the single trigger of the collapse-rows Controls area
      renderTrigger({onPress: () => setDrawerOpen(true), 'aria-haspopup': 'dialog', 'aria-expanded': isDrawerOpen})
    )
  }
  filterLabel="Filters" // name of the single mobile trigger. Default: "Filtrar"
  content={rowsFilteredByTheProduct}
/>
```

An active filter trigger is filled, and screen readers hear "Filtro aplicado" after its name, so keep
`aria-label` short and stable.

Empty state and announcements: the Table cannot know why `content` is empty or why it changed, so the product
writes what the Table says and gives the cause:

```tsx
<Table
  emptyCase={{
    noData: 'No rows yet',
    noResults: 'No rows match the filters',
    error: 'We could not load the rows',
  }}
  emptyCaseType={loadFailed ? 'error' : hasFilters ? 'noResults' : 'noData'} // the Table shows that text
  rowsAnnouncement={hasFilters ? `${rows.length} rows match Status: ${status}` : undefined}
  content={rows}
/>
```

Screen readers hear the `noResults` text politely and the `error` text at once. `rowsAnnouncement` is
announced each time it changes, so name the filter in it: two filters with the same count then give two texts.
Without rows, the `emptyCase` text replaces it. A single `emptyCase` node still works for every cause.

With `responsive="collapse-rows"`, the header is hidden on mobile. An area above the cards then shows a Select
"Ordenar por" and a direction button (when a column is sortable), and one filter trigger for all the columns
(when a column has `filter`). The direction button switches between ascending and descending; only the "Sin
ordenar" option of the Select removes the sort.

The types reject a sortable column without `sort` and `onSortChange`, and a column with `filter` without
`renderFilter`. For a heading in a variable, use `TableHeading` (sort and filter), `TableNonFilterableHeading`
(sort only), `TableNonSortableHeading` (filter only), or
`TableNonSortableHeading & TableNonFilterableHeading`.

### Grid / GridItem

For CSS Grid layouts (different from `GridLayout`):

```tsx
<Grid columns={3} gap={16}>
  <GridItem>Item 1</GridItem>
  <GridItem>Item 2</GridItem>
  <GridItem columnSpan={2}>Wide item</GridItem>
</Grid>

<Grid columns={{minSize: 200}} gap={16}>
  {items.map((item) => <GridItem key={item.id}>{item.content}</GridItem>)}
</Grid>
```

### Drawer

```tsx
const [isOpen, setIsOpen] = React.useState(false);

<Drawer
  open={isOpen}
  onClose={() => setIsOpen(false)}
  title="Drawer title"
  subtitle="Subtitle"
  description="Description"
  button={<ButtonPrimary onPress={() => setIsOpen(false)}>Action</ButtonPrimary>}
  secondaryButton={<ButtonSecondary onPress={() => setIsOpen(false)}>Cancel</ButtonSecondary>}
>
  <Stack space={16}>
    <Placeholder />
    <Placeholder />
  </Stack>
</Drawer>;
```

### Menu

```tsx
<Menu
  renderTarget={({ref, onPress, isMenuOpen}) => (
    <IconButton ref={ref} onPress={onPress} Icon={IconMoreOptionsRegular} aria-label="Options" />
  )}
  renderMenu={({ref, className}) => (
    <div ref={ref} className={className}>
      <MenuSection>
        <MenuItem label="Edit" onPress={() => {}} />
        <MenuItem label="Share" onPress={() => {}} />
        <MenuItem label="Delete" onPress={() => {}} destructive />
      </MenuSection>
    </div>
  )}
/>
```

## Icons

The icons live in a separate package, [@telefonica/mistica-icons](../packages/mistica-icons/README.md). Each
icon has its own module, and there is no barrel, so an application loads the icons that it uses and nothing
more.

Mistica ships ~2000 icons following the pattern `Icon{Name}{Variant}`:

- Variants: `Regular`, `Filled`, `Light`
- Module path: the name of the component in kebab case, for example `icon-search-regular`
- All accept `size` (number) and `color` (string) props

```tsx
import IconSearchRegular from '@telefonica/mistica-icons/icon-search-regular';
import IconHeartFilled from '@telefonica/mistica-icons/icon-heart-filled';

<IconSearchRegular size={24} color={skinVars.colors.neutralHigh} />
<IconHeartFilled size={24} color={skinVars.colors.error} />
```

Always use `color="currentColor"` when the icon should inherit color from its parent (e.g. inside buttons or
navigation actions).

## Hooks

| Hook                          | Returns                                                                      | Usage                                      |
| ----------------------------- | ---------------------------------------------------------------------------- | ------------------------------------------ |
| `useTheme()`                  | Theme context + `t()` translate function                                     | Access theme config, translate text tokens |
| `useScreenSize()`             | `{isMobile, isTablet, isDesktop, isDesktopOrBigger, isTabletOrSmaller, ...}` | Responsive rendering                       |
| `useDialog()`                 | `{alert, confirm, dialog}`                                                   | Show imperative dialogs                    |
| `useSnackbar()`               | `{openSnackbar}`                                                             | Show snackbar notifications                |
| `useForm()`                   | Form context                                                                 | Advanced form logic                        |
| `useThemeVariant()`           | Current variant string                                                       | Check current variant context              |
| `useIsInViewport({ref})`      | boolean                                                                      | Detect if element is visible               |
| `useElementDimensions({ref})` | `{width, height}`                                                            | Get element dimensions                     |
