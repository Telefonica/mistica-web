# Testing: No Branching Inside Tests

## 💡 Convention

A test must execute a single, linear sequence of arrange → act → assert steps. Never gate steps with `if`,
`switch`, ternary, or `&&` based on the input row. When `test.each` rows would require different paths, split
them into separate `test.each` blocks, one per scenario.

## Benefits

- Each test fails for exactly one reason, making diagnostics obvious.
- Coverage is explicit: a skipped step in a branch can never silently hide a missing assertion.
- Test bodies stay readable as a recipe rather than a decision tree.
- Refactors are safer because every row goes through the same code path.

## 👀 Examples

### ✅ Good: split scenarios into separate `test.each` blocks

```typescriptreact
const idleTestParams = [
    {
        description: 'shows the buttons and reacts to a click when idle',
        givenIsUploading: false,
        expectedClickedButtonToken: '%(change_name_upload_document_button)Gallery',
    },
];

const uploadingTestParams = [
    {
        description: 'shows disabled buttons with a spinner while uploading',
        givenIsUploading: true,
    },
];

test.each(idleTestParams)('$description', async ({expectedClickedButtonToken}) => {
    const page = await openStoryPage({controls: {isUploading: false}});
    await (await screen.findByRole('button', {token: expectedClickedButtonToken})).click();
    await expectScreenshot(page);
});

test.each(uploadingTestParams)('$description', async () => {
    const page = await openStoryPage({controls: {isUploading: true}});
    await expectScreenshot(page);
});
```

### ❌ Bad: a single `test.each` with conditional steps

```typescriptreact
test.each(testParams)('$description', async ({givenIsUploading, expectedButtonTokens}) => {
    const page = await openStoryPage({controls: {isUploading: givenIsUploading}});

    if (!givenIsUploading) {
        await (await screen.findByRole('button', {token: expectedButtonTokens[0]})).click();
    }

    await expectScreenshot(page);
});
```

### ❌ Bad: branching inside `mockImplementation` to validate the request

`mockImplementation` with `if/else throw` is a hidden assertion smuggled into the arrange step. It fails as an
opaque thrown value, hides what was expected, and silently swallows extra calls.

```typescriptreact
server
    .spyOn('SomeAgent', 'doThing')
    .mockImplementation(({request: {foo, bar}}) => {
        if (foo === EXPECTED_FOO && bar === EXPECTED_BAR) return RESPONSE;
        else throw '';
    });
```

### ✅ Good: arrange with `mockResult`, assert with `toHaveBeenCalledWith`

```typescriptreact
const doThingMock = server.spyOn('SomeAgent', 'doThing').mockResult(RESPONSE);

// ...act...

expect(doThingMock).toHaveBeenCalledWith({
    request: expect.objectContaining({foo: EXPECTED_FOO, bar: EXPECTED_BAR}),
});
```