import { Ensure, includes, isGreaterThan } from '@serenity-js/assertions';
import { Task } from '@serenity-js/core';
import { By, Page, PageElement, Text } from '@serenity-js/web';

const appRoot = () => PageElement.located(By.css('#root')).describedAs('the app root');

/** Comprobaciones visibles de la pantalla actual. */
export const AppScreen = {
  hasTitleWith: (text: string) =>
    Task.where(`#actor sees the page title contains "${text}"`, Ensure.that(Page.current().title(), includes(text))),

  isNotBlank: () =>
    Task.where('#actor sees the screen is not blank', Ensure.that(Text.of(appRoot()).length, isGreaterThan(0))),
};
