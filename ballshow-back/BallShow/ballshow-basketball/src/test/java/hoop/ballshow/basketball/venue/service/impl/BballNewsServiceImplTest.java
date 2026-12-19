package hoop.ballshow.basketball.venue.service.impl;

import hoop.ballshow.basketball.venue.domain.BballNews;
import hoop.ballshow.basketball.venue.mapper.BballNewsMapper;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Collections;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BballNewsServiceImplTest
{
    @Mock
    private BballNewsMapper bballNewsMapper;

    @InjectMocks
    private BballNewsServiceImpl service;

    @Test
    void selectBballNewsByNewsId_shouldDelegateToMapper()
    {
        BballNews expected = new BballNews();
        expected.setNewsId(9L);
        when(bballNewsMapper.selectBballNewsByNewsId(9L)).thenReturn(expected);

        BballNews actual = service.selectBballNewsByNewsId(9L);

        assertSame(expected, actual);
        verify(bballNewsMapper).selectBballNewsByNewsId(9L);
    }

    @Test
    void selectBballNewsList_shouldDefaultRecordSourceToManualWhenBlank()
    {
        BballNews query = new BballNews();
        when(bballNewsMapper.selectBballNewsList(query)).thenReturn(Collections.emptyList());

        List<BballNews> result = service.selectBballNewsList(query);

        assertEquals("manual", query.getRecordSource());
        assertEquals(Collections.emptyList(), result);
        verify(bballNewsMapper).selectBballNewsList(query);
    }

    @Test
    void selectBballNewsList_shouldKeepExistingRecordSource()
    {
        BballNews query = new BballNews();
        query.setRecordSource("sync");
        when(bballNewsMapper.selectBballNewsList(query)).thenReturn(Collections.emptyList());

        service.selectBballNewsList(query);

        assertEquals("sync", query.getRecordSource());
        verify(bballNewsMapper).selectBballNewsList(query);
    }

    @Test
    void deleteBballNewsByNewsIds_shouldDelegateToMapper()
    {
        Long[] ids = {1L, 2L};
        when(bballNewsMapper.deleteBballNewsByNewsIds(ids)).thenReturn(2);

        int deleted = service.deleteBballNewsByNewsIds(ids);

        assertEquals(2, deleted);
        verify(bballNewsMapper).deleteBballNewsByNewsIds(ids);
    }
}