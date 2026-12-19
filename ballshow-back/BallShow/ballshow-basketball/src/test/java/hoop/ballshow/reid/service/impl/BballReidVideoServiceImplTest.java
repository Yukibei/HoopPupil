package hoop.ballshow.reid.service.impl;

import hoop.ballshow.common.core.domain.entity.SysUser;
import hoop.ballshow.common.core.domain.model.LoginUser;
import hoop.ballshow.reid.domain.BballReidVideoTask;
import hoop.ballshow.reid.mapper.BballReidVideoResultMapper;
import hoop.ballshow.reid.mapper.BballReidVideoTaskMapper;
import hoop.ballshow.reid.client.ReidApiClient;
import hoop.ballshow.reid.support.ReidVideoSchemaSupport;
import hoop.ballshow.basketball.player.mapper.BballGalleryMapper;
import hoop.ballshow.basketball.player.mapper.BballPlayerMapper;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.Collections;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BballReidVideoServiceImplTest
{
    @Mock
    private BballReidVideoTaskMapper videoTaskMapper;

    @Mock
    private ReidVideoSchemaSupport schemaSupport;

    @Mock
    private BballReidVideoResultMapper videoResultMapper;

    @Mock
    private ReidApiClient reidApiClient;

    @Mock
    private BballGalleryMapper galleryMapper;

    @Mock
    private BballPlayerMapper playerMapper;

    @InjectMocks
    private BballReidVideoServiceImpl service;

    @BeforeEach
    void setUpSecurityContext()
    {
        SysUser user = new SysUser();
        user.setUserId(88L);
        user.setUserName("video-history-user");
        LoginUser loginUser = new LoginUser(88L, 1L, user, Collections.emptySet());
        SecurityContextHolder.getContext().setAuthentication(
            new UsernamePasswordAuthenticationToken(loginUser, null, Collections.emptyList())
        );
    }

    @AfterEach
    void clearSecurityContext()
    {
        SecurityContextHolder.clearContext();
    }

    @Test
    void getTaskHistory_shouldOnlyQueryCurrentUserTasks()
    {
        BballReidVideoTask query = new BballReidVideoTask();
        query.setStatus("2");
        List<BballReidVideoTask> expected = Collections.singletonList(new BballReidVideoTask());
        when(videoTaskMapper.selectBballReidVideoTaskList(any(BballReidVideoTask.class))).thenReturn(expected);

        List<BballReidVideoTask> result = service.getTaskHistory(query);

        ArgumentCaptor<BballReidVideoTask> captor = ArgumentCaptor.forClass(BballReidVideoTask.class);
        verify(videoTaskMapper).selectBballReidVideoTaskList(captor.capture());
        assertEquals(88L, captor.getValue().getUserId());
        assertEquals("2", captor.getValue().getStatus());
        assertSame(expected, result);
    }

    @Test
    void getTimeline_shouldRejectAnotherUsersTaskBeforeReadingResults()
    {
        when(videoTaskMapper.selectBballReidVideoTaskByIdAndUserId(41L, 88L)).thenReturn(null);

        org.junit.jupiter.api.Assertions.assertThrows(
            hoop.ballshow.common.exception.ServiceException.class,
            () -> service.getTimeline(41L)
        );

        verifyNoInteractions(videoResultMapper);
    }

    @Test
    void deleteVideoTasks_shouldScopeTaskAndResultDeletionToCurrentUser()
    {
        Long[] taskIds = {41L, 42L};

        service.deleteVideoTaskByIds(taskIds);

        verify(videoResultMapper).deleteResultsByTaskIdsAndUserId(taskIds, 88L);
        verify(videoTaskMapper).deleteBballReidVideoTaskByIdsAndUserId(taskIds, 88L);
    }
}
